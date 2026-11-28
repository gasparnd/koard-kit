import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { manifestLocation, parseManifest, selectInstallationTools } from '../../src/services/manifest.js';

const root = resolve('virtual-installation');
const context = { scope: 'project' as const, roots: { project: root } };
const file = { root: 'project', path: '.agents/rules.md', tools: ['opencode'], ownership: 'file', checksum: 'a'.repeat(64) };
function manifest() {
  return { schemaVersion: 1, cliVersion: '0.1.0', coreVersion: '0.1.0', ...context,
    tools: ['opencode', 'codex'], files: [file], createdDirectories: [{ root: 'project', path: '.agents' }], recovery: 'clean' };
}
const parse = (value: unknown) => parseManifest(JSON.stringify(value), context);

test('validates and canonicalizes a manifest without reading or writing files', () => {
  const value = manifest();
  expect(parse(value)).toEqual({ ...value, tools: ['codex', 'opencode'] });
  expect(value.tools).toEqual(['opencode', 'codex']);
  expect(parse(parse(value))).toEqual(parse(value));
});

test('resolves only the explicitly selected manifest location', () => {
  const home = resolve('virtual-home');
  expect(manifestLocation('project', { project: root, home })).toBe(resolve(root, '.koard-kit/manifest.json'));
  expect(manifestLocation('global', { home, project: root })).toBe(resolve(home, '.koard-kit/manifest.json'));
  expect(() => manifestLocation('global', { project: root })).toThrow();
  expect(() => manifestLocation('project', { project: 'relative' })).toThrow();
});

test('requires explicit matching scope and installed tool selection', () => {
  const parsed = parse(manifest());
  expect(selectInstallationTools(parsed, 'project', ['opencode'])).toEqual(['opencode']);
  expect(selectInstallationTools(parsed, 'project', ['opencode', 'codex'])).toEqual(['codex', 'opencode']);
  for (const tools of [[], ['missing'], ['opencode', 'opencode']]) {
    expect(() => selectInstallationTools(parsed, 'project', tools)).toThrow();
  }
  expect(() => selectInstallationTools(parsed, 'global', ['opencode'])).toThrow();
});

test('retains pending recovery but refuses to start another lifecycle selection', () => {
  const parsed = parse({ ...manifest(), recovery: 'pending' });
  expect(parsed.recovery).toBe('pending');
  expect(() => selectInstallationTools(parsed, 'project', ['opencode'])).toThrow('Installation recovery is pending.');
});

test.each([null, [], {}, { ...manifest(), schemaVersion: 2 }, { ...manifest(), extra: true },
  { ...manifest(), cliVersion: '' }, { ...manifest(), coreVersion: 3 }, { ...manifest(), recovery: 'done' },
  { ...manifest(), scope: 'global' }, { ...manifest(), roots: { project: resolve('another-root') } },
  { ...manifest(), tools: ['opencode', 'opencode'] }, { ...manifest(), tools: [] },
])('rejects malformed schema or identity: %j', (value) => {
  expect(() => parse(value)).toThrow();
});

test.each(['../escape', '/absolute', 'C:/escape', '..\\escape', 'a//b', 'a/./b', 'a/../b', '', '.',
  '.koard-kit/manifest.json', 'a\u0000b', 'a/CON', 'a/file.', 'a/file '])('rejects unsafe managed paths: %j', (path) => {
  expect(() => parse({ ...manifest(), files: [{ ...file, path }] })).toThrow();
  expect(() => parse({ ...manifest(), createdDirectories: [{ root: 'project', path }] })).toThrow();
});

test.each([{ ...file, root: 'unknown' }, { ...file, tools: ['unknown'] }, { ...file, checksum: 'bad' },
  { ...file, ownership: 'adopted' }, { ...file, extra: true }, { ...file, tools: [] }])('rejects invalid ownership records: %j', (record) => {
  expect(() => parse({ ...manifest(), files: [record] })).toThrow();
});

test('rejects aliases, duplicates and file/directory collisions', () => {
  for (const path of [file.path, '.AGENTS/RULES.md', '.agents/rules.md/child']) {
    expect(() => parse({ ...manifest(), files: [file, { ...file, path }] })).toThrow();
  }
  expect(() => parse({ ...manifest(), createdDirectories: [{ root: 'project', path: file.path }] })).toThrow();
  expect(() => parse({ ...manifest(), createdDirectories: [{ root: 'project', path: '.agents' }, { root: 'project', path: '.AGENTS' }] })).toThrow();
});

test('supports explicit roots and checks ownership collisions across root aliases', () => {
  const roots = { project: root, config: resolve(root, '.agents') };
  const value = { ...manifest(), roots };
  expect(parseManifest(JSON.stringify(value), { ...context, roots }).roots).toEqual(roots);
  expect(() => parseManifest(JSON.stringify({ ...value, files: [file, { ...file, root: 'config', path: 'rules.md' }] }), { ...context, roots })).toThrow();
  expect(() => parseManifest('{broken', context)).toThrow();
});
