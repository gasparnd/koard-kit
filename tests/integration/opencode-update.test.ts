import { mkdtemp, realpath, readFile, writeFile, readdir, stat, chmod, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { beforeEach, afterEach, expect, test } from 'vitest';
import { loadBundledCore } from '../../src/core/catalog.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';
import { prepareOpenCodeUpdate } from '../../src/services/opencode-update.js';
import { runCli } from '../../src/program.js';

let root: string;
let core: Awaited<ReturnType<typeof loadBundledCore>>;
let originals: Record<string, string>;
beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'koard-update-')));
  core = await loadBundledCore();
  const install = await prepareOpenCodeInstallation({ root, scope: 'project', version: '0.1.0', core });
  await install.apply();
  originals = Object.fromEntries(await Promise.all(['.koard-kit/manifest.json', ...install.files.map((f) => `.opencode/${f.path}`)]
    .map(async (path) => [path, await readFile(join(root, path), 'utf8')])));
});
afterEach(async () => { await rm(root, { recursive: true, force: true }); });
function nextCore() {
  const withoutDelegation = (entry: (typeof core.agents)[number]) => ({ ...entry,
    references: { ...entry.references, skills: entry.references.skills.filter((name) => name !== 'delegation') },
  });
  return { ...core,
    agents: core.agents.map((entry, index) => ({ ...withoutDelegation(entry), body: entry.body + (index === 0 ? '\nUpdated architecture guidance.\n' : '') })),
    harnesses: core.harnesses.map(withoutDelegation),
    skills: [...core.skills.filter((s) => s.name !== 'delegation'), { ...core.skills[0]!, name: 'additional' }],
  };
}
const prepare = (desired = nextCore(), version = '0.2.0') => prepareOpenCodeUpdate({ root, scope: 'project', tools: ['opencode'], version, core: desired });
async function preserved() {
  for (const [path, bytes] of Object.entries(originals)) expect(await readFile(join(root, path), 'utf8')).toBe(bytes);
  expect(await readdir(join(root, '.koard-kit'))).toEqual(['manifest.json']);
}

test('plans read-only, updates creates removes and preserves unrelated files, then repeats unchanged', async () => {
  await writeFile(join(root, '.opencode/agents/custom.md'), 'user data');
  const prepared = await prepare();
  await preserved();
  expect(new Set(prepared.plan.operations.map((op) => op.action))).toEqual(new Set(['create', 'replace', 'remove', 'unchanged']));
  expect((await prepared.apply()).status).toBe('updated');
  for (const file of opencodeAdapter.generate(nextCore(), 'project').files) expect(await readFile(join(root, '.opencode', file.path), 'utf8')).toBe(file.content);
  await expect(readFile(join(root, '.opencode/skills/koard-delegation/SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' });
  expect(await readFile(join(root, '.opencode/agents/custom.md'), 'utf8')).toBe('user data');
  const manifest = JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8'));
  expect(manifest.cliVersion).toBe('0.2.0');
  expect(manifest.coreVersion).toBe('0.2.0');
  const before = await stat(join(root, '.koard-kit/manifest.json'));
  expect((await (await prepare()).apply()).status).toBe('unchanged');
  expect((await stat(join(root, '.koard-kit/manifest.json'))).mtimeMs).toBe(before.mtimeMs);
});

test('modified owned files block the entire update', async () => {
  const path = '.opencode/agents/koard-architect.md';
  await writeFile(join(root, path), 'manual edit');
  const prepared = await prepare();
  expect(prepared.plan.conflicts).toHaveLength(1);
  await expect(prepared.apply()).rejects.toThrow();
  delete originals[path]; await preserved();
  expect(await readFile(join(root, path), 'utf8')).toBe('manual edit');
});

test.each(['create', 'replace', 'remove'])('rolls back after %s with original bytes and permissions', async (action) => {
  const path = join(root, '.opencode/agents/koard-architect.md');
  await chmod(path, 0o640);
  const prepared = await prepare();
  await expect(prepared.apply({ onProgress: (changed) => {
    if (prepared.plan.operations.find((op) => op.path === changed)?.action === action) throw new Error('injected');
  } })).rejects.toThrow('rollback complete');
  await preserved(); expect((await stat(path)).mode & 0o777).toBe(0o640);
  await expect(readFile(join(root, '.opencode/skills/koard-additional/SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' });
});

test('cancellation before and during application preserves the previous installation', async () => {
  const prepared = await prepare();
  expect((await prepared.apply({ signal: AbortSignal.abort() })).status).toBe('cancelled');
  const controller = new AbortController();
  expect((await prepared.apply({ signal: controller.signal, onProgress: () => controller.abort() })).status).toBe('cancelled');
  await preserved();
});

test('preserves an externally changed replacement and keeps recovery evidence', async () => {
  await expect((await prepare()).apply({ onProgress: async (path: string) => {
    await writeFile(join(root, path), 'external'); throw new Error('injected');
  } })).rejects.toThrow('recovery is pending');
  expect(await readFile(join(root, '.opencode/agents/koard-architect.md'), 'utf8')).toBe('external');
  expect(await readFile(join(root, '.koard-kit/pending.json'), 'utf8')).toContain('update');
  await expect(prepare()).rejects.toThrow('recovery is pending');
});

test.each([true, false, null])('CLI confirmation %s previews the bundled update and controls writes', async (answer) => {
  let out = ''; let err = '';
  expect(await runCli(['update'], { version: '0.2.0', cwd: root, interactive: true,
    stdout: (text) => { out += text; }, stderr: (text) => { err += text; },
    prompts: { selectProviders: async () => ['opencode'], selectScope: async () => 'project',
      ...{ confirmUpdate: async () => { await preserved(); expect(out).toContain('0.1.0 -> 0.2.0'); expect(out).toContain('.koard-kit/manifest.json'); return answer; } },
    },
  })).toBe(answer ? 0 : 130);
  if (answer) expect(JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8')).cliVersion).toBe('0.2.0');
  else { await preserved(); expect(err).toContain('No files were changed'); }
});
