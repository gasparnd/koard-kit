import { mkdtemp, realpath, readdir, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { runCli } from '../../src/program.js';
import type { SetupPrompts } from '../../src/setup/context.js';

let root: string;
beforeEach(async () => { root = await realpath(await mkdtemp(join(tmpdir(), 'koard-cli-setup-'))); });
afterEach(async () => { await rm(root, { recursive: true, force: true }); });

function fixture() {
  const stdout = vi.fn();
  const stderr = vi.fn();
  const prompts: SetupPrompts & { confirmInstallation(): Promise<boolean | null> } = {
    selectProviders: async () => ['opencode'],
    selectScope: async () => 'project',
    confirmInstallation: vi.fn(async () => true),
  };
  const run = () => runCli(['setup'], { version: '0.1.0', stdout, stderr,
    interactive: true, prompts, ...{ cwd: root } });
  return { stdout, stderr, prompts, run };
}

test('previews and confirms the project catalog, then repeats without changing bytes', async () => {
  const f = fixture();
  f.prompts.confirmInstallation = vi.fn(async () => {
    expect(await readdir(root)).toEqual([]);
    const output = f.stdout.mock.calls.flat().join('');
    expect(output).toContain(root);
    expect(output).toContain('.opencode/agents/koard-orchestrator.md');
    expect(output).toContain('.koard-kit/manifest.json');
    expect(output).toContain('Version: 0.1.0');
    expect(f.stderr.mock.calls.flat().join('')).toContain('not verified');
    return true;
  });
  expect(await f.run()).toBe(0);
  expect(f.prompts.confirmInstallation).toHaveBeenCalledOnce();
  const manifest = await readFile(join(root, '.koard-kit/manifest.json'), 'utf8');
  const parsed = JSON.parse(manifest);
  expect(parsed.files).toHaveLength(20);
  expect(parsed.tools).toEqual(['opencode']);
  expect(parsed.scope).toBe('project');
  expect(f.stdout.mock.calls.flat().join('')).toContain('Installation complete.');
  f.prompts.confirmInstallation = vi.fn(async () => true);
  expect(await f.run()).toBe(0);
  expect(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8')).toBe(manifest);
  expect(f.stdout.mock.calls.flat().join('')).toContain('Installation unchanged.');
});

test.each([false, null])('confirmation %s leaves the destination empty', async (answer) => {
  const f = fixture();
  f.prompts.confirmInstallation = vi.fn(async () => answer);
  expect(await f.run()).toBe(130);
  expect(await readdir(root)).toEqual([]);
  expect(f.stderr.mock.calls.flat().join('')).toContain('No files were changed.');
});

test.each(['mixed', 'global'] as const)('rejects unsupported %s selection without partial installation', async (selection) => {
  const f = fixture();
  if (selection === 'mixed') f.prompts.selectProviders = async () => ['opencode', 'codex'];
  else f.prompts.selectScope = async () => 'global';
  expect(await f.run()).toBe(1);
  expect(f.stderr.mock.calls.flat().join('')).toContain('Only single-tool OpenCode, Codex or Claude Code project installation is available.');
  expect(f.prompts.confirmInstallation).not.toHaveBeenCalled();
  expect(await readdir(root)).toEqual([]);
});

test('reports a conflicting file without confirmation or overwriting it', async () => {
  const f = fixture();
  const path = join(root, '.opencode/agents/koard-orchestrator.md');
  await mkdir(join(root, '.opencode/agents'), { recursive: true });
  await writeFile(path, 'user content');
  expect(await f.run()).toBe(1);
  expect(f.stderr.mock.calls.flat().join('')).toContain('unowned-file');
  expect(f.prompts.confirmInstallation).not.toHaveBeenCalled();
  expect(await readFile(path, 'utf8')).toBe('user content');
  expect(await readdir(root)).toEqual(['.opencode']);
});

test('revalidates state after confirmation instead of overwriting intervening edits', async () => {
  const f = fixture();
  const path = join(root, '.opencode/agents/koard-orchestrator.md');
  f.prompts.confirmInstallation = async () => {
    await mkdir(join(root, '.opencode/agents'), { recursive: true });
    await writeFile(path, 'intervening edit');
    return true;
  };
  expect(await f.run()).toBe(1);
  expect(await readFile(path, 'utf8')).toBe('intervening edit');
  expect(f.stderr.mock.calls.flat().join('')).toContain('Plan snapshot changed.');
  expect(f.stderr.mock.calls.flat().join('')).not.toContain('No files were changed');
  expect(f.stdout.mock.calls.flat().join('')).not.toContain('Installation complete.');
  expect(await readdir(root)).toEqual(['.opencode']);
});

test('reports pending recovery without confirmation or a misleading unchanged claim', async () => {
  const f = fixture();
  await mkdir(join(root, '.koard-kit'));
  await writeFile(join(root, '.koard-kit/pending.json'), 'pending');
  expect(await f.run()).toBe(1);
  expect(f.stderr.mock.calls.flat().join('')).toContain('recovery is pending');
  expect(f.stderr.mock.calls.flat().join('')).not.toContain('No files were changed');
  expect(f.prompts.confirmInstallation).not.toHaveBeenCalled();
  expect(await readFile(join(root, '.koard-kit/pending.json'), 'utf8')).toBe('pending');
});
