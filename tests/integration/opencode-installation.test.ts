import { mkdtemp, realpath, readFile, readdir, mkdir, writeFile, rm, symlink, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';
import { parseCore } from '../../src/core/parse.js';
import { parseManifest } from '../../src/services/manifest.js';
import { contentChecksum } from '../../src/services/snapshot.js';

const roots: string[] = [];
async function fixture(scope: 'project' | 'global' = 'project') {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'koard-install-')));
  roots.push(root);
  const core = parseCore([
    { kind: 'agents', path: 'agents/orchestrator.md', content: '---\nname: orchestrator\ndescription: Coordinate\nrules: [scope]\nharnesses: [feature-development]\n---\nWork inline.\n' },
    { kind: 'skills', path: 'skills/tdd/SKILL.md', content: '---\nname: tdd\ndescription: Test first\n---\nObserve RED.\n' },
    { kind: 'rules', path: 'rules/scope.md', content: '---\nname: scope\ndescription: Preserve scope\n---\nImplement only the approved outcome.\n' },
    { kind: 'harnesses', path: 'harnesses/feature-development.md', content: '---\nname: feature-development\ndescription: Approved feature\n---\nVerify the approved change.\n' },
  ]);
  return { core, root, scope, version: '0.1.0', ...(scope === 'global' ? { globalDirectory: '.config/opencode' } : {}) };
}
afterEach(async () => { for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true }); });

test.each(['project', 'global'] as const)('installs generated files and manifest, repeats without writing: %s', async (scope) => {
  const input = await fixture(scope);
  await writeFile(join(input.root, 'AGENTS.md'), 'USER INSTRUCTIONS');
  const prepared = await prepareOpenCodeInstallation(input);
  expect(await readdir(input.root)).toEqual(['AGENTS.md']);
  expect(prepared.plan.conflicts).toEqual([]);
  const result = await prepared.apply();
  expect(result.status).toBe('installed');
  const raw = await readFile(join(input.root, '.koard-kit/manifest.json'), 'utf8');
  const manifest = parseManifest(raw, { scope, roots: { installation: input.root } });
  expect(manifest).toEqual(result.manifest);
  expect(manifest.cliVersion).toBe('0.1.0');
  expect(manifest.coreVersion).toBe('0.1.0');
  expect(manifest.recovery).toBe('clean');
  expect(manifest.files).toHaveLength(3);
  expect(manifest.createdDirectories.length).toBeGreaterThan(0);
  for (const file of manifest.files) {
    const content = await readFile(join(input.root, file.path), 'utf8');
    expect(contentChecksum(content)).toBe(file.checksum);
    expect(content).toBe(prepared.files.find((generated) => file.path.endsWith(`/${generated.path}`))!.content);
    expect(file.tools).toEqual(['opencode']);
  }
  const repeated = await prepareOpenCodeInstallation(input);
  expect(repeated.plan.operations.every((op: { action: string }) => op.action === 'unchanged')).toBe(true);
  expect((await repeated.apply({ onProgress: () => { throw new Error('Unexpected write'); } })).status).toBe('unchanged');
  expect(await readFile(join(input.root, '.koard-kit/manifest.json'), 'utf8')).toBe(raw);
  expect(await readFile(join(input.root, 'AGENTS.md'), 'utf8')).toBe('USER INSTRUCTIONS');
  expect(await readdir(join(input.root, '.koard-kit'))).toEqual(['manifest.json']);
});

test('cancellation before apply and stale/unowned destinations cause no installation', async () => {
  const input = await fixture();
  const prepared = await prepareOpenCodeInstallation(input);
  const controller = new AbortController(); controller.abort();
  expect((await prepared.apply({ signal: controller.signal })).status).toBe('cancelled');
  expect(await readdir(input.root)).toEqual([]);
  await mkdir(join(input.root, '.opencode/agents'), { recursive: true });
  const target = join(input.root, '.opencode/agents/koard-orchestrator.md');
  await writeFile(target, 'UNOWNED');
  await expect(prepared.apply()).rejects.toThrow('Plan snapshot changed.');
  const conflict = await prepareOpenCodeInstallation(input);
  expect(conflict.plan.conflicts[0]!.reason).toBe('unowned-file');
  await expect(conflict.apply()).rejects.toThrow('Cannot apply a conflicting plan.');
  expect(await readFile(target, 'utf8')).toBe('UNOWNED');
});

test.each(['throw', 'cancel'] as const)('rolls back only new files after %s during apply', async (mode) => {
  const input = await fixture();
  const prepared = await prepareOpenCodeInstallation(input);
  const controller = new AbortController();
  const apply = prepared.apply({ signal: controller.signal, onProgress: () => {
    if (mode === 'cancel') controller.abort(); else throw new Error('Injected failure');
  } });
  if (mode === 'cancel') expect((await apply).status).toBe('cancelled');
  else await expect(apply).rejects.toThrow('rollback complete');
  expect(await readdir(input.root)).toEqual(['.koard-kit']);
  expect(await readdir(join(input.root, '.koard-kit'))).toEqual([]);
  expect((await (await prepareOpenCodeInstallation(input)).apply()).status).toBe('installed');
});

test('preserves external edits after a partial write and blocks further installations', async () => {
  const input = await fixture();
  const prepared = await prepareOpenCodeInstallation(input);
  await expect(prepared.apply({ onProgress: async (path: string) => {
    await writeFile(join(input.root, path), 'EXTERNAL EDIT');
    throw new Error('Injected failure');
  } })).rejects.toThrow('recovery is pending');
  expect(await readFile(join(input.root, '.opencode/agents/koard-orchestrator.md'), 'utf8')).toBe('EXTERNAL EDIT');
  expect(await readdir(join(input.root, '.koard-kit'))).toContain('pending.json');
  await expect(prepareOpenCodeInstallation(input)).rejects.toThrow('recovery is pending');
});

test('excludes simultaneous application and refuses modified installations or version updates', async () => {
  const input = await fixture();
  const first = await prepareOpenCodeInstallation(input);
  const second = await prepareOpenCodeInstallation(input);
  await first.apply({ onProgress: async () => { await expect(second.apply()).rejects.toThrow(); } });
  await expect(prepareOpenCodeInstallation({ ...input, version: '0.2.0' })).rejects.toThrow('update support');
  await writeFile(join(input.root, '.opencode/agents/koard-orchestrator.md'), 'MANUAL');
  expect((await prepareOpenCodeInstallation(input)).plan.conflicts).not.toHaveLength(0);
});

test('rejects unsafe control directories, pending evidence, and invalid manifests', async () => {
  const input = await fixture();
  const outside = await fixture();
  await symlink(outside.root, join(input.root, '.koard-kit'));
  await expect(prepareOpenCodeInstallation(input)).rejects.toThrow('symlink');
  await rm(join(input.root, '.koard-kit'));
  await mkdir(join(input.root, '.koard-kit'));
  await writeFile(join(input.root, '.koard-kit/pending.json'), 'incomplete');
  await expect(prepareOpenCodeInstallation(input)).rejects.toThrow('recovery is pending');
  await rm(join(input.root, '.koard-kit/pending.json'));
  await writeFile(join(input.root, '.koard-kit/manifest.json'), '{}');
  await expect(prepareOpenCodeInstallation(input)).rejects.toThrow();
  expect(await readdir(outside.root)).toEqual([]);
});

test('does not adopt an externally replaced file even if its bytes match', async () => {
  const input = await fixture();
  const prepared = await prepareOpenCodeInstallation(input);
  await expect(prepared.apply({ onProgress: async (path) => {
    const target = join(input.root, path);
    const content = await readFile(target, 'utf8');
    await rename(target, `${target}.external-backup`);
    await writeFile(target, content);
  } })).rejects.toThrow('recovery is pending');
  expect(await readdir(join(input.root, '.koard-kit'))).toEqual(['pending.json']);
});
