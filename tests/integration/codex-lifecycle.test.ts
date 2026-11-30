import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mkdtemp, readFile, readdir, realpath, rm, mkdir, writeFile, symlink, chmod, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runCli } from '../../src/program.js';
import { loadBundledCore } from '../../src/core/catalog.js';
import { codexAdapter } from '../../src/adapters/codex.js';
import { prepareCodexInstallation, prepareCodexUpdate, prepareCodexUninstallation } from '../../src/services/codex-lifecycle.js';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';
import { prepareOpenCodeUpdate } from '../../src/services/opencode-update.js';
import { prepareOpenCodeUninstallation } from '../../src/services/opencode-uninstallation.js';

let root: string;
beforeEach(async () => { root = await realpath(await mkdtemp(join(tmpdir(), 'koard-codex-lifecycle-'))); });
afterEach(async () => { await rm(root, { recursive: true, force: true }); });
const input = async () => ({ root, scope: 'project' as const, tools: ['codex'], version: '0.1.0', core: await loadBundledCore() });
async function snapshot() {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return Object.fromEntries(await Promise.all(entries.filter(entry => entry.isFile()).map(async entry => {
    const path = join(entry.parentPath, entry.name);
    return [path.slice(root.length + 1), [(await readFile(path)).toString('base64'), (await stat(path)).mode & 0o777]];
  })));
}
function cli(command: string, confirm = true, tool: 'codex' | 'opencode' = 'codex') {
  const stdout = vi.fn(); const stderr = vi.fn();
  const prompts = { selectProviders: async () => [tool], selectScope: async () => 'project' as const,
    confirmInstallation: vi.fn(async () => confirm), confirmUpdate: vi.fn(async () => confirm),
    confirmUninstallation: vi.fn(async () => confirm) };
  return { stdout, stderr, prompts, run: () => runCli([command], { version: '0.1.0', cwd: root, interactive: true, stdout, stderr, prompts }) };
}

test('Codex CLI installs exact outputs, repeats, updates without changes and uninstalls preserving foreign files', async () => {
  for (const dir of ['.codex/agents', '.agents/skills/foreign']) await mkdir(join(root, dir), { recursive: true });
  for (const path of ['AGENTS.md', '.codex/config.toml', '.codex/agents/custom.toml', '.agents/skills/foreign/SKILL.md']) await writeFile(join(root, path), 'foreign\n');
  const original = await snapshot();
  const f = cli('setup'); expect(await f.run()).toBe(0);
  expect(f.stdout.mock.calls.flat().join('')).toContain('Tools: Codex');
  expect(f.stderr.mock.calls.flat().join('')).toContain('not native enforcement');
  const generated = codexAdapter.generate(await loadBundledCore(), 'project').files;
  for (const file of generated) expect(await readFile(join(root, file.path), 'utf8')).toBe(file.content);
  const manifest = JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8'));
  expect(manifest.tools).toEqual(['codex']);
  expect(manifest.files.map((file: { path: string }) => file.path)).toEqual(generated.map(file => file.path));
  const installed = await snapshot();
  expect(await f.run()).toBe(0); expect(await snapshot()).toEqual(installed);
  expect(await cli('update').run()).toBe(0); expect(await snapshot()).toEqual(installed);
  expect(await cli('uninstall').run()).toBe(0); expect(await snapshot()).toEqual(original);
});

test.each(['setup', 'update', 'uninstall'])('Codex %s cancellation preserves every file', async command => {
  if (command !== 'setup') await (await prepareCodexInstallation(await input())).apply();
  const before = await snapshot();
  expect(await cli(command, false).run()).toBe(130);
  expect(await snapshot()).toEqual(before);
});

test.each(['update', 'uninstall'])('Codex %s blocks modified content before confirmation', async command => {
  await (await prepareCodexInstallation(await input())).apply();
  await writeFile(join(root, '.codex/agents/koard-architect.toml'), 'manual edit');
  const before = await snapshot(); const f = cli(command);
  expect(await f.run()).toBe(1);
  expect(f.prompts.confirmUpdate).not.toHaveBeenCalled(); expect(f.prompts.confirmUninstallation).not.toHaveBeenCalled();
  expect(await snapshot()).toEqual(before);
});

test('Codex update reconciles create/replace/remove and rolls back an injected failure', async () => {
  const initial = await input();
  const extra = { ...initial.core.skills[0]!, name: 'retired-probe' };
  await (await prepareCodexInstallation({ ...initial, core: { ...initial.core, skills: [...initial.core.skills, extra] } })).apply();
  const original = await snapshot();
  const next = { ...initial, version: '0.2.0', core: { ...initial.core,
    skills: [...initial.core.skills, { ...extra, name: 'new-probe' }],
    rules: initial.core.rules.map(rule => ({ ...rule, body: rule.body + '\nAdditional rule.\n' })) } };
  const plan = await prepareCodexUpdate(next);
  expect(new Set(plan.plan.operations.map(op => op.action))).toEqual(new Set(['create', 'replace', 'remove', 'unchanged']));
  await expect(plan.apply({ onProgress: () => { throw new Error('injected'); } })).rejects.toThrow('rollback complete');
  expect(await snapshot()).toEqual(original);
  expect((await (await prepareCodexUpdate(next)).apply()).status).toBe('updated');
  expect(await readFile(join(root, '.agents/skills/koard-new-probe/SKILL.md'), 'utf8')).toContain(extra.body);
  await expect(readFile(join(root, '.agents/skills/koard-retired-probe/SKILL.md'))).rejects.toThrow();
  expect(JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8')).coreVersion).toBe('0.2.0');
});

test('Codex uninstall rollback restores bytes and modes, and pending recovery blocks all commands', async () => {
  await (await prepareCodexInstallation(await input())).apply();
  await chmod(join(root, '.codex/agents/koard-qa.toml'), 0o640);
  const before = await snapshot();
  await expect((await prepareCodexUninstallation(await input())).apply({ onProgress: () => { throw new Error('injected'); } })).rejects.toThrow();
  expect(await snapshot()).toEqual(before);
  await writeFile(join(root, '.koard-kit/pending.json'), 'pending');
  const pending = await snapshot();
  for (const command of ['setup', 'update', 'uninstall']) expect(await cli(command).run()).toBe(1);
  expect(await snapshot()).toEqual(pending);
});

test('Codex rejects linked destination trees without writing through them', async () => {
  await mkdir(join(root, 'outside')); await symlink(join(root, 'outside'), join(root, '.agents'));
  expect(await cli('setup').run()).toBe(1);
  expect(await readdir(join(root, 'outside'))).toEqual([]);
  await expect(readFile(join(root, '.koard-kit/manifest.json'))).rejects.toThrow();
});

test.each(['.codex/config.toml', 'AGENTS.md', '.agents/skills/foreign/SKILL.md'])('rejects forged ownership of %s', async path => {
  const base = await input();
  await (await prepareCodexInstallation(base)).apply();
  const manifestPath = join(root, '.koard-kit/manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.files[0].path = path;
  await writeFile(manifestPath, JSON.stringify(manifest));
  const before = await snapshot();
  await expect(prepareCodexUpdate(base)).rejects.toThrow('Unsupported Codex installation');
  await expect(prepareCodexUninstallation(base)).rejects.toThrow('Unsupported Codex installation');
  expect(await snapshot()).toEqual(before);
});

test('revalidates Codex files after confirmation and preserves external edits', async () => {
  const base = await input();
  await (await prepareCodexInstallation(base)).apply();
  const update = await prepareCodexUpdate(base);
  const uninstall = await prepareCodexUninstallation(base);
  await writeFile(join(root, '.codex/agents/koard-qa.toml'), 'changed after preview');
  const before = await snapshot();
  await expect(update.apply()).rejects.toThrow();
  await expect(uninstall.apply()).rejects.toThrow();
  expect(await snapshot()).toEqual(before);
});

test.each(['codex', 'opencode'] as const)('%s installation cannot be adopted by the other provider', async tool => {
  const base = await input();
  await (await (tool === 'codex' ? prepareCodexInstallation(base) : prepareOpenCodeInstallation(base))).apply();
  const before = await snapshot();
  const other = tool === 'codex' ? 'opencode' : 'codex';
  for (const command of ['setup', 'update', 'uninstall']) expect(await cli(command, true, other).run()).toBe(1);
  const selected = { ...base, tools: [other] };
  await expect(other === 'codex' ? prepareCodexUpdate(selected) : prepareOpenCodeUpdate(selected)).rejects.toThrow();
  await expect(other === 'codex' ? prepareCodexUninstallation(selected) : prepareOpenCodeUninstallation(selected)).rejects.toThrow();
  expect(await snapshot()).toEqual(before);
});

test.each(['setup', 'update', 'uninstall'])('%s rejects mixed selection and global Codex without changes', async command => {
  for (const [selection, scope] of [[['opencode', 'codex'], 'project'], [['codex'], 'global']] as const) {
    const f = cli(command);
    expect(await runCli([command], { version: '0.1.0', cwd: root, interactive: true, stdout: f.stdout, stderr: f.stderr,
      prompts: { ...f.prompts, selectProviders: async () => [...selection], selectScope: async () => scope } })).toBe(1);
    expect(await readdir(root)).toEqual([]);
  }
});
