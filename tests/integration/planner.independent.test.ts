import { afterEach, test, expect } from 'vitest';
import { mkdtemp, mkdir, writeFile, readFile, readdir, lstat, readlink, symlink, link, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createInstallationPlan as plan, revalidatePlan, type PlanningInput } from '../../src/services/planner.js';
import { contentChecksum as hash } from '../../src/services/snapshot.js';

const roots: string[] = [];
afterEach(async () => { for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true }); });
async function inventory(root: string): Promise<string> {
  const result = [];
  for (const name of (await readdir(root)).sort()) {
    const path = join(root, name), stat = await lstat(path);
    result.push([name, stat.mode, stat.ino, stat.nlink, stat.size,
      stat.isSymbolicLink() ? await readlink(path) : stat.isDirectory() ? await inventory(path) :
      stat.isFile() ? (await readFile(path)).toString('hex') : 'special']);
  }
  return JSON.stringify(result);
}
async function fixture() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'koard-guard-')));
  roots.push(root);
  const context = { scope: 'project' as const, roots: { project: root } };
  const file = { root: 'project', path: 'agent.md', tools: ['alpha'], ownership: 'file' as const, content: 'new' };
  const input: PlanningInput = { context, tools: ['alpha'], intent: 'setup', manifest: null, desired: [file] };
  const manifest = (tools = ['alpha'], recovery = 'clean', ownership = 'file', checksum = hash('old')) =>
    JSON.stringify({ schemaVersion: 1, cliVersion: '1.0.0', coreVersion: '1.0.0', ...context,
      tools, recovery, files: [{ ...file, content: undefined, tools, ownership, checksum }], createdDirectories: [] });
  return { root, file, input, manifest };
}

for (const kind of ['unowned', 'modified', 'missing', 'symlink', 'parent-link', 'hardlink', 'binary', 'directory', 'fifo', 'alias', 'owner']) {
  test(`${kind} rejects without mutation`, async () => {
    const { root, input, file, manifest } = await fixture();
    let request = input, reason = '';
    if (kind === 'unowned') { await writeFile(join(root, file.path), 'new'); reason = 'unowned-file'; }
    if (kind === 'modified' || kind === 'missing') {
      request = { ...input, intent: 'update', manifest: manifest() };
      if (kind === 'modified') await writeFile(join(root, file.path), 'user edits');
      reason = kind === 'modified' ? 'modified-file' : 'missing-owned-file';
    }
    if (kind === 'symlink') { await writeFile(join(root, 'outside'), 'keep'); await symlink('outside', join(root, file.path)); reason = 'symlink'; }
    if (kind === 'parent-link') { await mkdir(join(root, 'outside')); await symlink('outside', join(root, 'nested')); request = { ...input, desired: [{ ...file, path: 'nested/agent.md' }] }; reason = 'symlink'; }
    if (kind === 'hardlink') { await writeFile(join(root, 'outside'), 'keep'); await link(join(root, 'outside'), join(root, file.path)); reason = 'not-an-independent-file'; }
    if (kind === 'binary') { await writeFile(join(root, file.path), Buffer.from([255, 0])); reason = 'not-utf8'; }
    if (kind === 'directory') { await mkdir(join(root, file.path)); reason = 'not-an-independent-file'; }
    if (kind === 'fifo') {
      execFileSync('mkfifo', [join(root, file.path)], { env: { PATH: '/usr/bin:/bin', HOME: root, TMPDIR: root } });
      reason = 'not-an-independent-file';
    }
    if (kind === 'alias') { await writeFile(join(root, 'AGENT.md'), 'keep'); reason = 'path-alias'; }
    if (kind === 'owner') { await writeFile(join(root, file.path), 'old'); request = { ...input, intent: 'update', manifest: manifest(['alpha', 'beta']) }; reason = 'unselected-owner'; }
    const before = await inventory(root);
    const result = await plan(request);
    expect(result).toEqual({ context: input.context, operations: [], conflicts: [{ path: join(root, request.desired[0]!.path), reason }] });
    expect(await inventory(root)).toBe(before);
    await expect(revalidatePlan(result)).rejects.toThrow('Cannot apply a conflicting plan.');
  });
}

test('selection, recovery, collisions and schema fail before mutations', async () => {
  const { root, input, file, manifest } = await fixture();
  const cases: [PlanningInput, string][] = [
    [{ ...input, tools: [] }, 'Invalid installation manifest or selection.'],
    [{ ...input, tools: ['alpha', 'alpha'] }, 'Invalid installation manifest or selection.'],
    [{ ...input, intent: 'update' }, 'Invalid planning request.'],
    [{ ...input, manifest: manifest(['alpha'], 'pending') }, 'Installation recovery is pending.'],
    [{ ...input, manifest: manifest().replace('"schemaVersion":1', '"schemaVersion":2') }, 'Unsupported manifest schema version.'],
    [{ ...input, desired: [file, { ...file, path: 'AGENT.md' }] }, 'Invalid installation manifest or selection.'],
    [{ ...input, desired: [{ ...file, path: '../escape' }] }, 'Expected a safe relative managed path.'],
  ];
  for (const [request, error] of cases) {
    const before = await inventory(root);
    await expect(plan(request)).rejects.toThrow(error);
    expect(await inventory(root)).toBe(before);
  }
});

test('creation, idempotence, snapshot change and shared-owner retention', async () => {
  const { root, input, file, manifest } = await fixture();
  const before = await inventory(root);
  const first = await plan(input);
  expect(first.operations[0]?.action).toBe('create');
  expect(await plan(input)).toEqual(first);
  await revalidatePlan(first);
  expect(await inventory(root)).toBe(before);
  await writeFile(join(root, file.path), 'old');
  await expect(revalidatePlan(first)).rejects.toThrow('Plan snapshot changed.');
  const update = await plan({ ...input, intent: 'update', manifest: manifest() });
  expect(update.operations[0]?.action).toBe('replace');
  await revalidatePlan(update);
  await writeFile(join(root, file.path), 'changed');
  await expect(revalidatePlan(update)).rejects.toThrow('Plan snapshot changed.');
  const retained = await plan({ ...input, intent: 'uninstall', desired: [], manifest: manifest(['alpha', 'beta']) });
  expect(retained.operations).toEqual([]);
  expect(retained.conflicts).toEqual([]);
});

test('block consent preserves external bytes and tracks full snapshot', async () => {
  const { root, input, file } = await fixture();
  const outside = '\ufeffuser\r\nno final newline';
  await writeFile(join(root, file.path), outside);
  const request = { ...input, desired: [{ ...file, ownership: 'block' as const }] };
  const denied = await plan(request);
  expect(denied.conflicts[0]?.reason).toBe('consent-required');
  const before = await inventory(root);
  const approved = await plan({ ...request, consents: [{ path: join(root, file.path), fileChecksum: hash(outside) }] });
  expect(approved.operations[0]?.content).toBe('<!-- koard-kit:begin -->\nnew\n<!-- koard-kit:end -->\n' + outside);
  await revalidatePlan(approved);
  expect(await inventory(root)).toBe(before);
  await writeFile(join(root, file.path), outside + '!');
  await expect(revalidatePlan(approved)).rejects.toThrow('Plan snapshot changed.');
});

test('root guards, global selection, retained collisions and atomic conflict output', async () => {
  const { root, input, file, manifest } = await fixture();
  await mkdir(join(root, 'real'));
  await symlink('real', join(root, 'alias'));
  for (const [name, reason] of [['absent', 'unavailable-root-or-path'], ['alias', 'symlink']] as const) {
    const result = await plan({ ...input, context: { scope: 'global', roots: { project: join(root, name) } } });
    expect(result.conflicts).toEqual([{ path: join(root, name, file.path), reason }]);
  }
  await writeFile(join(root, 'parent'), 'user data');
  expect((await plan({ ...input, desired: [{ ...file, path: 'parent/child' }] })).conflicts[0]?.reason).toBe('not-a-directory');
  await writeFile(join(root, file.path), 'user data');
  const before = await inventory(root);
  const mixed = await plan({ ...input, desired: [file, { ...file, path: 'free.md' }] });
  expect(mixed.operations).toEqual([]);
  expect(mixed.conflicts).toEqual([{ path: join(root, file.path), reason: 'unowned-file' }]);
  await expect(plan({ ...input, intent: 'update', manifest: manifest(['beta']), desired: [] })).rejects.toThrow('Invalid installation manifest or selection.');
  await expect(plan({ ...input, manifest: manifest(['beta']), desired: [{ ...file, path: 'agent.md/nested' }] })).rejects.toThrow('Invalid installation manifest or selection.');
  await expect(plan({ ...input, desired: [{ ...file, path: 'é.md' }, { ...file, path: 'e\u0301.md' }] })).rejects.toThrow('Invalid installation manifest or selection.');
  const global = await plan({ ...input, context: { ...input.context, scope: 'global' }, desired: [{ ...file, path: 'global.md' }] });
  expect(global.operations[0]?.action).toBe('create');
  expect(await inventory(root)).toBe(before);
});
