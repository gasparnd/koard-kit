import type { InstallationScope } from '../setup/context.js';
import { resolve, sep } from 'node:path';
import { destinationKey, managedDestination, validateRoot } from './paths.js';

export interface ManifestContext {
  readonly scope: InstallationScope;
  readonly roots: Readonly<Record<string, string>>;
}
export interface ManagedPath {
  readonly root: string;
  readonly path: string;
}
export interface ManagedFile extends ManagedPath {
  readonly tools: readonly string[];
  readonly ownership: 'file' | 'block';
  readonly checksum: string;
}
export interface InstallationManifest extends ManifestContext {
  readonly schemaVersion: 1;
  readonly cliVersion: string;
  readonly coreVersion: string;
  readonly tools: readonly string[];
  readonly files: readonly ManagedFile[];
  readonly createdDirectories: readonly ManagedPath[];
  readonly recovery: 'clean' | 'pending';
}

function assert(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid installation manifest or selection.');
}
function record(value: unknown): asserts value is Record<string, unknown> {
  assert(value !== null && typeof value === 'object' && !Array.isArray(value));
}
function keys(value: Record<string, unknown>, expected: string[]): void {
  assert(Object.keys(value).sort().join(',') === [...expected].sort().join(','));
}
function identifiers(value: unknown): asserts value is string[] {
  assert(Array.isArray(value) && value.length > 0 && value.every((item) =>
    typeof item === 'string' && /^[a-z][a-z0-9-]*$/.test(item)) && new Set(value).size === value.length);
}
function roots(value: unknown): asserts value is Record<string, string> {
  record(value);
  identifiers(Object.keys(value));
  for (const root of Object.values(value)) validateRoot(root);
}
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function parseManifest(json: string, context: ManifestContext): InstallationManifest {
  let value: unknown;
  try { value = JSON.parse(json); } catch { throw new Error('Invalid manifest JSON.'); }
  record(value);
  keys(value, ['schemaVersion', 'cliVersion', 'coreVersion', 'scope', 'roots', 'tools', 'files', 'createdDirectories', 'recovery']);
  if (value.schemaVersion !== 1) throw new Error('Unsupported manifest schema version.');
  assert((context.scope === 'project' || context.scope === 'global') && value.scope === context.scope);
  roots(context.roots);
  roots(value.roots);
  assert(Object.keys(value.roots).length === Object.keys(context.roots).length);
  for (const [id, root] of Object.entries(value.roots)) assert(context.roots[id] === root);
  for (const version of [value.cliVersion, value.coreVersion]) {
    assert(typeof version === 'string' && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version));
  }
  identifiers(value.tools);
  assert(value.recovery === 'clean' || value.recovery === 'pending');
  assert(Array.isArray(value.files) && Array.isArray(value.createdDirectories));
  const locations: { path: string; file: boolean }[] = [];
  for (const [entries, isFile] of [[value.files, true], [value.createdDirectories, false]] as const) {
    for (const entry of entries) {
      record(entry);
      keys(entry, isFile ? ['root', 'path', 'tools', 'ownership', 'checksum'] : ['root', 'path']);
      assert(typeof entry.root === 'string' && Object.hasOwn(value.roots, entry.root));
      assert(typeof entry.path === 'string');
      const path = destinationKey(managedDestination(value.roots[entry.root]!, entry.path));
      assert(!locations.some((previous) => previous.path === path ||
        (previous.file && path.startsWith(previous.path + sep)) ||
        (isFile && previous.path.startsWith(path + sep))));
      locations.push({ path, file: isFile });
      if (isFile) {
        identifiers(entry.tools);
        assert(entry.tools.every((tool) => (value.tools as string[]).includes(tool)));
        assert(entry.ownership === 'file' || entry.ownership === 'block');
        assert(typeof entry.checksum === 'string' && /^[a-f0-9]{64}$/.test(entry.checksum));
      }
    }
  }
  const manifest = value as unknown as InstallationManifest;
  const order = (a: ManagedPath, b: ManagedPath) => compare(a.root, b.root) || compare(a.path, b.path);
  return {
    ...manifest, roots: Object.fromEntries(Object.entries(manifest.roots).sort(([a], [b]) => compare(a, b))),
    tools: [...manifest.tools].sort(compare),
    files: manifest.files.map((file) => ({ ...file, tools: [...file.tools].sort(compare) })).sort(order),
    createdDirectories: [...manifest.createdDirectories].sort(order),
  };
}

export function manifestLocation(scope: InstallationScope, roots: { home?: string; project?: string }): string {
  assert(scope === 'project' || scope === 'global');
  const root = scope === 'project' ? roots.project : roots.home;
  validateRoot(root);
  return resolve(root, '.koard-kit/manifest.json');
}

export function selectInstallationTools(manifest: InstallationManifest, scope: InstallationScope, tools: readonly string[]): readonly string[] {
  assert(scope === manifest.scope);
  identifiers(tools);
  assert(tools.every((tool) => manifest.tools.includes(tool)));
  if (manifest.recovery !== 'clean') throw new Error('Installation recovery is pending.');
  return [...tools].sort(compare);
}
