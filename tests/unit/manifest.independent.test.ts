import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { manifestLocation, parseManifest, selectInstallationTools } from '../../src/services/manifest.js';

const scratch = mkdtempSync(join(tmpdir(), 'koard-manifest-test-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));
const invalid = 'Invalid installation manifest or selection.';
const unsafe = 'Expected a safe relative managed path.';
const context = { scope: 'project' as const, roots: { project: '/isolated/project' } };
const file = (path = 'AGENTS.md') => ({ root: 'project', path, tools: ['alpha'], ownership: 'block', checksum: 'a'.repeat(64) });
const fixture = () => ({ schemaVersion: 1, cliVersion: '0.1.0', coreVersion: '1.0.0', ...structuredClone(context), tools: ['beta', 'alpha'], files: [file()], createdDirectories: [], recovery: 'clean' });
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
function reject(value: unknown, message = invalid, ctx = context) {
  const json = JSON.stringify(value);
  const path = join(scratch, 'manifest-probe.json');
  writeFileSync(path, json);
  const before = hash(readFileSync(path, 'utf8'));
  const contextBefore = JSON.stringify(ctx);
  expect(() => parseManifest(readFileSync(path, 'utf8'), ctx)).toThrowError(new Error(message));
  expect(hash(readFileSync(path, 'utf8'))).toBe(before);
  expect(JSON.stringify(ctx)).toBe(contextBefore);
}

test('valid metadata, deterministic selection and input preservation', () => {
  const value = fixture();
  const before = JSON.stringify(value);
  const parsed = parseManifest(before, context);
  expect(parsed).toEqual({ ...value, tools: ['alpha', 'beta'] });
  expect(JSON.stringify(value)).toBe(before);
  const selection = ['beta', 'alpha'];
  expect(selectInstallationTools(parsed, 'project', selection)).toEqual(['alpha', 'beta']);
  expect(selection).toEqual(['beta', 'alpha']);
  expect(manifestLocation('project', { project: '/isolated/project' })).toBe('/isolated/project/.koard-kit/manifest.json');
  expect(manifestLocation('global', { home: '/isolated/home' })).toBe('/isolated/home/.koard-kit/manifest.json');
  const global = { ...fixture(), scope: 'global' as const };
  expect(parseManifest(JSON.stringify(global), { ...context, scope: 'global' }).scope).toBe('global');
  expect(parseManifest(JSON.stringify({ ...fixture(), files: [], createdDirectories: [] }), context).files).toEqual([]);
});

test.each([0, 2, '1', null])('rejects schema %j', (schemaVersion) => reject({ ...fixture(), schemaVersion }, 'Unsupported manifest schema version.'));
test.each(['', '/', '../x', 'a/../x', './x', 'a//x', 'a/', '/tmp/x', 'C:/x', 'a\\b', 'a\u0000b', '.KOARD-KIT/x', 'a/.koard-kit/x', 'NUL.txt', 'a.', 'a '])('rejects unsafe path %j', (path) => reject({ ...fixture(), files: [file(path)] }, unsafe));
test.each(['shared', '', null, 'FILE'])('rejects ownership %j', (ownership) => reject({ ...fixture(), files: [{ ...file(), ownership }] }));
test.each(['', 'a'.repeat(63), 'g'.repeat(64), null])('rejects checksum %j', (checksum) => reject({ ...fixture(), files: [{ ...file(), checksum }] }));
test.each([
  { scope: 'global' }, { roots: { project: '/elsewhere' } }, { roots: {} },
  { roots: { project: '/isolated/project', extra: '/extra' } },
  { tools: [] }, { tools: ['alpha', 'alpha'] }, { tools: ['Alpha'] },
  { recovery: 'unknown' }, { extra: true }, { files: [{ ...file(), root: 'missing' }] },
  { files: [{ ...file(), tools: ['missing'] }] }, { files: [{ ...file(), extra: true }] },
])('rejects malformed or unbound metadata %j', (patch) => reject({ ...fixture(), ...patch }));

test.each([
  ['AGENTS.md', 'agents.md'], ['café.md', 'cafe\u0301.md'], ['a', 'a/b'], ['a/b', 'a'],
])('rejects aliases and file ancestors %j %j', (first, second) => reject({ ...fixture(), files: [file(first), file(second)] }));
test('checks cross-root collision and directory boundaries', () => {
  const roots = { project: '/isolated/project', nested: '/isolated/project/nested' };
  reject({ ...fixture(), roots, files: [file('nested/a'), { ...file('a'), root: 'nested' }] }, invalid, { ...context, roots });
  reject({ ...fixture(), createdDirectories: [{ root: 'project', path: 'AGENTS.md' }] });
  reject({ ...fixture(), createdDirectories: [{ root: 'project', path: 'AGENTS.md/sub' }] });
  expect(parseManifest(JSON.stringify({ ...fixture(), files: [file('dir/a')], createdDirectories: [{ root: 'project', path: 'dir' }] }), context).createdDirectories).toHaveLength(1);
});

test('explicit selection and pending inspection cannot authorize new operations', () => {
  const parsed = parseManifest(JSON.stringify(fixture()), context);
  for (const tools of [[], ['missing'], ['alpha', 'alpha']]) {
    expect(() => selectInstallationTools(parsed, 'project', tools)).toThrowError(new Error(invalid));
  }
  expect(() => selectInstallationTools(parsed, 'global', ['alpha'])).toThrowError(new Error(invalid));
  const pending = parseManifest(JSON.stringify({ ...fixture(), recovery: 'pending' }), context);
  const before = JSON.stringify(pending);
  expect(() => selectInstallationTools(pending, 'project', ['alpha'])).toThrowError(new Error('Installation recovery is pending.'));
  expect(JSON.stringify(pending)).toBe(before);
});

test('reports exact JSON and explicit-root errors', () => {
  expect(() => parseManifest('{', context)).toThrowError(new Error('Invalid manifest JSON.'));
  for (const root of [undefined, 'relative', '/isolated/../project', '/isolated/\u0000']) {
    expect(() => manifestLocation('project', root === undefined ? {} : { project: root })).toThrowError(new Error('Expected an explicit normalized absolute root.'));
  }
});
