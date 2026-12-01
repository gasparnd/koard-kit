import { mkdtemp, realpath, readFile, readdir, writeFile, rm, chmod, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { beforeEach, afterEach, expect, test } from 'vitest';
import { loadBundledCore } from '../../src/core/catalog.js';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';
import { prepareOpenCodeUninstallation } from '../../src/services/opencode-uninstallation.js';
import { runCli } from '../../src/program.js';

let root: string;
let originals: Record<string, string>;
beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'koard-uninstall-')));
  const installation = await prepareOpenCodeInstallation({ root, scope: 'project', version: '0.1.0', core: await loadBundledCore() });
  await installation.apply();
  originals = Object.fromEntries(await Promise.all([
    '.koard-kit/manifest.json', ...installation.files.map((file) => `.opencode/${file.path}`),
  ].map(async (path) => [path, await readFile(join(root, path), 'utf8')])));
});
afterEach(async () => { await rm(root, { recursive: true, force: true }); });
const prepare = () => prepareOpenCodeUninstallation({ root, scope: 'project', tools: ['opencode'] });
async function preserved() {
  for (const [path, content] of Object.entries(originals)) expect(await readFile(join(root, path), 'utf8')).toBe(content);
  expect(await readdir(join(root, '.koard-kit'))).toEqual(['manifest.json']);
}

test('plans without writes, removes owned bytes and manifest, preserves unrelated files', async () => {
  const other = join(root, '.opencode/agents/custom.md');
  await writeFile(other, 'external');
  const prepared = await prepare();
  await preserved();
  expect(prepared.plan.operations).toHaveLength(20);
  expect((await prepared.apply()).status).toBe('uninstalled');
  for (const path of Object.keys(originals)) await expect(readFile(join(root, path))).rejects.toMatchObject({ code: 'ENOENT' });
  expect(await readFile(other, 'utf8')).toBe('external');
  expect(await readdir(join(root, '.koard-kit'))).toEqual([]);
});

test.each(['modified', 'missing'])('blocks the entire plan for a %s managed file', async (kind) => {
  const path = '.opencode/agents/koard-orchestrator.md';
  if (kind === 'modified') await writeFile(join(root, path), 'manual edit');
  else await rm(join(root, path));
  const prepared = await prepare();
  expect(prepared.plan.conflicts).toHaveLength(1);
  await expect(prepared.apply()).rejects.toThrow();
  delete originals[path];
  await preserved();
  if (kind === 'modified') expect(await readFile(join(root, path), 'utf8')).toBe('manual edit');
});

test('revalidates after planning and preserves an intervening change', async () => {
  const prepared = await prepare();
  const path = '.opencode/agents/koard-orchestrator.md';
  await writeFile(join(root, path), 'external change');
  await expect(prepared.apply()).rejects.toThrow();
  delete originals[path];
  await preserved();
  expect(await readFile(join(root, path), 'utf8')).toBe('external change');
});

test('restores deleted files after an injected failure', async () => {
  const prepared = await prepare();
  await expect(prepared.apply({ onProgress: () => { throw new Error('injected'); } })).rejects.toThrow('rollback complete');
  await preserved();
});

test('preserves permission changes between removals and restores earlier removals', async () => {
  const prepared = await prepare();
  const first = prepared.plan.operations[0]!.path;
  const second = join(root, prepared.plan.operations[1]!.path);
  await chmod(second, 0o640);
  await expect(prepared.apply({ onProgress: async (path) => {
    if (path === first) await chmod(second, 0o400);
  } })).rejects.toThrow('rollback complete');
  expect((await stat(second)).mode & 0o777).toBe(0o400);
  await preserved();
});

test('cancels before writing and rolls back cancellation during removal', async () => {
  const prepared = await prepare();
  expect((await prepared.apply({ signal: AbortSignal.abort() })).status).toBe('cancelled');
  await preserved();
  const controller = new AbortController();
  expect((await prepared.apply({ signal: controller.signal, onProgress: () => controller.abort() })).status).toBe('cancelled');
  await preserved();
});

test('keeps recovery evidence instead of overwriting a file recreated during failure', async () => {
  const prepared = await prepare();
  await expect(prepared.apply({ onProgress: async (path: string) => {
    await writeFile(join(root, path), 'external replacement');
    throw new Error('injected');
  } })).rejects.toThrow('recovery is pending');
  expect(await readFile(join(root, '.opencode/agents/koard-architect.md'), 'utf8')).toBe('external replacement');
  expect(await readFile(join(root, '.koard-kit/pending.json'), 'utf8')).toContain('uninstall');
  await expect(prepare()).rejects.toThrow('recovery is pending');
});

test('rejects out-of-provider manifest paths even with a matching checksum', async () => {
  const manifest = JSON.parse(originals['.koard-kit/manifest.json']!);
  const first = manifest.files[0];
  await writeFile(join(root, 'unrelated.md'), originals[first.path]!);
  first.path = 'unrelated.md';
  await writeFile(join(root, '.koard-kit/manifest.json'), JSON.stringify(manifest));
  await expect(prepare()).rejects.toThrow('Unsupported OpenCode installation');
  expect(await readFile(join(root, 'unrelated.md'), 'utf8')).toBe(originals['.opencode/agents/koard-architect.md']);
});

test.each([true, false, null])('CLI confirmation %s controls deletion after preview', async (answer) => {
  let stdout = ''; let stderr = '';
  const code = await runCli(['uninstall'], {
    version: '0.1.0', cwd: root, interactive: true,
    stdout: (text) => { stdout += text; }, stderr: (text) => { stderr += text; },
    prompts: { selectProviders: async () => ['opencode'], selectScope: async () => 'project',
      ...{ confirmUninstallation: async () => {
        await preserved();
        expect(stdout).toContain('remove: .opencode/agents/koard-orchestrator.md');
        expect(stdout).toContain('.koard-kit/manifest.json');
        return answer;
      } },
    },
  });
  expect(code).toBe(answer ? 0 : 130);
  if (answer) {
    expect(stdout).toContain('Uninstallation complete.');
    await expect(readFile(join(root, '.koard-kit/manifest.json'))).rejects.toMatchObject({ code: 'ENOENT' });
  } else { expect(stderr).toContain('No files were changed.'); await preserved(); }
});

test('CLI rejects mixed selection without deleting anything', async () => {
  let stderr = '';
  expect(await runCli(['uninstall'], { version: '0.1.0', cwd: root, interactive: true,
    stdout: () => {}, stderr: (text) => { stderr += text; },
    prompts: { selectProviders: async () => ['opencode', 'codex'], selectScope: async () => 'project' },
  })).toBe(1);
  expect(stderr).toContain('Only single-tool OpenCode, Codex or Claude Code project uninstallation is available.');
  await preserved();
});
