import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { chmod, mkdir, mkdtemp, readFile, readdir, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadBundledCore } from '../../src/core/catalog.js';
import { claudeAdapter } from '../../src/adapters/claude.js';
import { codexAdapter } from '../../src/adapters/codex.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import { createDefaultAdapterRegistry } from '../../src/adapters/index.js';
import { runCli } from '../../src/program.js';
import type { Provider } from '../../src/setup/context.js';
import { prepareClaudeInstallation, prepareClaudeUpdate, prepareClaudeUninstallation } from '../../src/services/claude-lifecycle.js';

let root: string;
beforeEach(async () => { root = await realpath(await mkdtemp(join(tmpdir(), 'koard-claude-lifecycle-'))); });
afterEach(async () => { await rm(root, { recursive: true, force: true }); });
const input = async () => ({ root, scope: 'project' as const, tools: ['claude'], version: '0.1.0', core: await loadBundledCore() });
async function snapshot() {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return Object.fromEntries(await Promise.all(entries.filter(e => e.isFile()).map(async e => {
    const path = join(e.parentPath, e.name);
    return [path.slice(root.length + 1), [(await readFile(path)).toString('base64'), (await stat(path)).mode & 0o777]];
  })));
}
function cli(command: string, tools: Provider[] = ['claude'], confirm = true, scope: 'project' | 'global' = 'project') {
  const stdout = vi.fn(); const stderr = vi.fn(); const confirmation = vi.fn(async () => confirm);
  return { stdout, stderr, confirmation, run: () => runCli([command], { version: '0.1.0', cwd: root, interactive: true, stdout, stderr,
    prompts: { selectProviders: async () => tools, selectScope: async () => scope,
      confirmInstallation: confirmation, confirmUpdate: confirmation, confirmUninstallation: confirmation } }) };
}

test.each(['opencode', 'codex', 'claude'] as const)('%s lifecycle preserves its exact outputs and unrelated content', async tool => {
  await mkdir(join(root, '.claude/agents'), { recursive: true });
  for (const path of ['CLAUDE.md', 'AGENTS.md', '.claude/settings.json', '.claude/agents/custom.md']) await writeFile(join(root, path), 'unrelated\n');
  const before = await snapshot();
  const setup = cli('setup', [tool]); expect(await setup.run()).toBe(0); expect(setup.confirmation).toHaveBeenCalledOnce();
  const core = await loadBundledCore();
  const adapter = { opencode: opencodeAdapter, codex: codexAdapter, claude: claudeAdapter }[tool];
  const expected = adapter.generate(core, 'project').files.map(f => ({ ...f, path: tool === 'opencode' ? `.opencode/${f.path}` : f.path }));
  for (const file of expected) expect(await readFile(join(root, file.path), 'utf8')).toBe(file.content);
  const manifest = JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8'));
  expect(manifest.tools).toEqual([tool]); expect(manifest.files.map((f: { path: string }) => f.path)).toEqual(expected.map(f => f.path));
  const installed = await snapshot();
  expect(await setup.run()).toBe(0); expect(await snapshot()).toEqual(installed);
  expect(await cli('update', [tool]).run()).toBe(0); expect(await snapshot()).toEqual(installed);
  expect(await cli('uninstall', [tool]).run()).toBe(0); expect(await snapshot()).toEqual(before);
});

test('registers Claude lifecycle without certifying every native capability', () => {
  expect(createDefaultAdapterRegistry().list().map(a => a.id)).toEqual(['claude', 'codex', 'opencode']);
  expect(claudeAdapter.capabilities('project').installation.status).toBe('supported');
  expect(claudeAdapter.capabilities('global').installation.status).toBe('unsupported');
  expect(claudeAdapter.capabilities('project').toolPermissions.status).toBe('unverified');
});

test.each(['setup', 'update', 'uninstall'])('Claude %s cancellation preserves files and modes', async command => {
  if (command !== 'setup') await (await prepareClaudeInstallation(await input())).apply();
  const before = await snapshot();
  expect(await cli(command, ['claude'], false).run()).toBe(130); expect(await snapshot()).toEqual(before);
});

test('manual installation is neither adopted, updated nor removed', async () => {
  for (const file of claudeAdapter.generate(await loadBundledCore(), 'project').files) {
    await mkdir(dirname(join(root, file.path)), { recursive: true });
    await writeFile(join(root, file.path), file.content);
  }
  const before = await snapshot();
  for (const command of ['setup', 'update', 'uninstall']) {
    const f = cli(command); expect(await f.run()).toBe(1); expect(f.confirmation).not.toHaveBeenCalled();
    expect(await snapshot()).toEqual(before);
  }
});

test.each(['update', 'uninstall'])('Claude %s rejects manual edits and post-plan races', async command => {
  const base = await input(); await (await prepareClaudeInstallation(base)).apply();
  const prepared = await (command === 'update' ? prepareClaudeUpdate(base) : prepareClaudeUninstallation(base));
  await writeFile(join(root, '.claude/agents/koard-qa.md'), 'manual edit');
  const before = await snapshot(); const f = cli(command);
  expect(await f.run()).toBe(1); expect(f.confirmation).not.toHaveBeenCalled();
  await expect(prepared.apply()).rejects.toThrow(); expect(await snapshot()).toEqual(before);
});

test('Claude update replaces exact bytes, creates and retires skills, and rolls back failures', async () => {
  const base = await input(); const extra = { ...base.core.skills[0]!, name: 'retired-probe' };
  await (await prepareClaudeInstallation({ ...base, core: { ...base.core, skills: [...base.core.skills, extra] } })).apply();
  await chmod(join(root, '.claude/agents/koard-architect.md'), 0o640);
  const before = await snapshot();
  const next = { ...base, version: '0.2.0', core: { ...base.core, skills: [...base.core.skills, { ...extra, name: 'new-probe' }],
    rules: base.core.rules.map(r => ({ ...r, body: `${r.body}\nAdditional verified rule.\n` })) } };
  const prepared = await prepareClaudeUpdate(next);
  expect(new Set(prepared.plan.operations.map(o => o.action))).toEqual(new Set(['create', 'replace', 'remove', 'unchanged']));
  await expect(prepared.apply({ onProgress: () => { throw new Error('injected'); } })).rejects.toThrow('rollback complete');
  expect(await snapshot()).toEqual(before);
  expect((await (await prepareClaudeUpdate(next)).apply()).status).toBe('updated');
  for (const file of claudeAdapter.generate(next.core, 'project').files) expect(await readFile(join(root, file.path), 'utf8')).toBe(file.content);
  await expect(readFile(join(root, '.claude/skills/koard-retired-probe/SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' });
  expect(JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8')).coreVersion).toBe('0.2.0');
});

test('Claude uninstall rollback restores modes and pending recovery blocks every command', async () => {
  await (await prepareClaudeInstallation(await input())).apply();
  await chmod(join(root, '.claude/agents/koard-qa.md'), 0o640);
  const before = await snapshot();
  await expect((await prepareClaudeUninstallation(await input())).apply({ onProgress: () => { throw new Error('injected'); } })).rejects.toThrow('rollback complete');
  expect(await snapshot()).toEqual(before);
  await writeFile(join(root, '.koard-kit/pending.json'), 'pending'); const pending = await snapshot();
  for (const command of ['setup', 'update', 'uninstall']) expect(await cli(command).run()).toBe(1);
  expect(await snapshot()).toEqual(pending);
});

test.each(['CLAUDE.md', '.claude/settings.json', '.claude/agents/custom.md', '.claude/skills/foreign/SKILL.md'])('rejects forged Claude ownership of %s', async path => {
  const base = await input(); await (await prepareClaudeInstallation(base)).apply();
  const manifestPath = join(root, '.koard-kit/manifest.json'); const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.files[0].path = path; await writeFile(manifestPath, JSON.stringify(manifest)); const before = await snapshot();
  await expect(prepareClaudeUpdate(base)).rejects.toThrow('Unsupported Claude Code installation');
  await expect(prepareClaudeUninstallation(base)).rejects.toThrow('Unsupported Claude Code installation');
  expect(await snapshot()).toEqual(before);
});

test.each(['setup', 'update', 'uninstall'])('%s rejects mixed, global and mismatched provider selection', async command => {
  for (const tools of [['claude', 'opencode'], ['claude', 'codex']] as Provider[][]) expect(await cli(command, tools).run()).toBe(1);
  expect(await cli(command, ['claude'], true, 'global').run()).toBe(1); expect(await readdir(root)).toEqual([]);
  await (await prepareClaudeInstallation(await input())).apply(); const before = await snapshot();
  for (const tool of ['codex', 'opencode'] as const) expect(await cli(command, [tool]).run()).toBe(1);
  expect(await snapshot()).toEqual(before);
});

test.each(['codex', 'opencode'] as const)('Claude cannot adopt an existing %s installation', async tool => {
  expect(await cli('setup', [tool]).run()).toBe(0); const before = await snapshot();
  for (const command of ['setup', 'update', 'uninstall']) expect(await cli(command).run()).toBe(1);
  expect(await snapshot()).toEqual(before);
});

test('Claude rejects a symlink destination before writing through it', async () => {
  await mkdir(join(root, 'outside')); await symlink(join(root, 'outside'), join(root, '.claude'));
  expect(await cli('setup').run()).toBe(1); expect(await readdir(join(root, 'outside'))).toEqual([]);
  await expect(readFile(join(root, '.koard-kit/manifest.json'))).rejects.toMatchObject({ code: 'ENOENT' });
});
