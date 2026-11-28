import { createHash } from 'node:crypto';
import { linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { createInstallationPlan, revalidatePlan } from '../../src/services/planner.js';
import type { DesiredFile, PlanningInput } from '../../src/services/planner.js';

let root: string;
beforeEach(() => { root = realpathSync(mkdtempSync(join(tmpdir(), 'koard-planner-'))); });
afterEach(() => rmSync(root, { recursive: true, force: true }));
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const file = (path = 'rules.md', content = 'Rules'): DesiredFile => ({ root: 'project', path, content, tools: ['alpha'], ownership: 'file' });
function input(desired = [file()]): PlanningInput {
  return { context: { scope: 'project', roots: { project: root } }, tools: ['alpha'], intent: 'setup', manifest: null, desired };
}
function owned(files = [file()], recovery = 'clean') {
  return JSON.stringify({ ...input().context, schemaVersion: 1, cliVersion: '0.1.0', coreVersion: '0.1.0', tools: ['alpha', 'beta'],
    files: files.map(({ content, ...entry }) => ({ ...entry, checksum: hash(content) })), createdDirectories: [], recovery });
}

test('plans deterministic creations without writing anything and detects later changes', async () => {
  const request = input([file('z/a'), file('a')]);
  const plan = await createInstallationPlan(request);
  expect(plan.conflicts).toEqual([]);
  expect(plan.operations.map(({ path, action, expectedChecksum }) => ({ path, action, expectedChecksum })))
    .toEqual([{ path: 'a', action: 'create', expectedChecksum: null }, { path: 'z/a', action: 'create', expectedChecksum: null }]);
  expect(existsSync(join(root, 'z'))).toBe(false);
  expect(await createInstallationPlan({ ...request, desired: [...request.desired].reverse() })).toEqual(plan);
  await expect(revalidatePlan(plan)).resolves.toBeUndefined();
  writeFileSync(join(root, 'a'), 'New user file');
  await expect(revalidatePlan(plan)).rejects.toThrow();
  expect(readFileSync(join(root, 'a'), 'utf8')).toBe('New user file');
});

test('plans owned replacement, no-op and removal without mutating files', async () => {
  writeFileSync(join(root, 'rules.md'), 'Rules');
  const base = { ...input(), manifest: owned(), intent: 'update' as const };
  expect((await createInstallationPlan(base)).operations[0]?.action).toBe('unchanged');
  const plan = await createInstallationPlan({ ...base, desired: [file('rules.md', 'Next')] });
  expect(plan.operations[0]).toMatchObject({ action: 'replace', content: 'Next', expectedChecksum: hash('Rules'), checksum: hash('Next') });
  const removed = await createInstallationPlan({ ...base, intent: 'uninstall', desired: [] });
  expect(removed.operations[0]).toMatchObject({ action: 'remove', content: null, checksum: null, expectedChecksum: hash('Rules') });
  expect(readFileSync(join(root, 'rules.md'), 'utf8')).toBe('Rules');
});

test('never adopts identical unowned files or overwrites manual edits', async () => {
  writeFileSync(join(root, 'rules.md'), 'Rules');
  expect((await createInstallationPlan(input())).conflicts[0]?.reason).toBe('unowned-file');
  writeFileSync(join(root, 'rules.md'), 'User edit');
  for (const intent of ['update', 'uninstall'] as const) {
    const plan = await createInstallationPlan({ ...input(intent === 'uninstall' ? [] : [file()]), manifest: owned(), intent });
    expect(plan.operations).toEqual([]);
    expect(plan.conflicts[0]?.reason).toBe('modified-file');
  }
  expect(readFileSync(join(root, 'rules.md'), 'utf8')).toBe('User edit');
});

test('blocks unknown schemas, pending recovery, empty selection and duplicate destinations', async () => {
  await expect(createInstallationPlan({ ...input(), manifest: owned(undefined, 'pending') })).rejects.toThrow('Installation recovery is pending.');
  await expect(createInstallationPlan({ ...input(), manifest: owned().replace('"schemaVersion":1', '"schemaVersion":2') })).rejects.toThrow();
  await expect(createInstallationPlan({ ...input(), tools: [] })).rejects.toThrow();
  await expect(createInstallationPlan(input([file(), file()]))).rejects.toThrow();
  await expect(createInstallationPlan(input([file('../escape')]))).rejects.toThrow();
});

test.each(['leaf', 'parent', 'root', 'hardlink', 'directory', 'alias'])('rejects unsafe filesystem destinations: %s', async (kind) => {
  const outside = join(root, 'outside');
  writeFileSync(outside, 'Outside');
  let request = input();
  if (kind === 'leaf') symlinkSync(outside, join(root, 'rules.md'));
  if (kind === 'parent') { symlinkSync(root, join(root, 'linked')); request = input([file('linked/rules.md')]); }
  if (kind === 'root') { symlinkSync(root, join(root, 'linked')); request = { ...request, context: { ...request.context, roots: { project: join(root, 'linked') } } }; }
  if (kind === 'hardlink') linkSync(outside, join(root, 'rules.md'));
  if (kind === 'directory') mkdirSync(join(root, 'rules.md'));
  if (kind === 'alias') writeFileSync(join(root, 'RULES.md'), 'Other');
  const plan = await createInstallationPlan(request);
  expect(plan.conflicts).toHaveLength(1);
  expect(plan.operations).toEqual([]);
  expect(readFileSync(outside, 'utf8')).toBe('Outside');
});

test('preserves unselected ownership and rejects cross-tool ancestor collisions', async () => {
  writeFileSync(join(root, 'rules.md'), 'Rules');
  const both = { ...file(), tools: ['alpha', 'beta'] };
  const plan = await createInstallationPlan({ ...input([file('rules.md', 'Next')]), manifest: owned([both]), intent: 'update' });
  expect(plan.conflicts[0]?.reason).toBe('unselected-owner');
  expect((await createInstallationPlan({ ...input([]), manifest: owned([both]), intent: 'uninstall' })).operations).toEqual([]);
  await expect(createInstallationPlan({ ...input([file('rules.md/child')]), manifest: owned([{ ...file(), tools: ['beta'] }]) })).rejects.toThrow();
});

test('uses block ownership and snapshot-bound consent while preserving outside bytes', async () => {
  const current = '# User rules\r\nNo newline';
  writeFileSync(join(root, 'rules.md'), current);
  const desired = { ...file(), ownership: 'block' as const };
  const request = input([desired]);
  expect((await createInstallationPlan(request)).conflicts[0]?.reason).toBe('consent-required');
  const plan = await createInstallationPlan({ ...request, consents: [{ path: join(root, 'rules.md'), fileChecksum: hash(current) }] });
  expect(plan.operations[0]?.content).toBe('<!-- koard-kit:begin -->\nRules\n<!-- koard-kit:end -->\n' + current);
  expect(readFileSync(join(root, 'rules.md'), 'utf8')).toBe(current);
});
