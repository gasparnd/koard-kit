import { parseDocument } from 'yaml';
import { componentKinds } from './types.js';
import type { ComponentKind, CoreComponent, CoreDefinition, CoreSource } from './types.js';

const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowedFields = new Set(['name', 'description', 'license', 'compatibility', 'metadata', ...componentKinds]);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isIdentifier = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 64 && identifier.test(value);

function fail(source: CoreSource, message: string): never {
  throw new Error(`${source.path}: ${message}`);
}

function parseSource(source: CoreSource): CoreComponent {
  const normalized = source.content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(normalized);
  if (!header) fail(source, 'expected YAML frontmatter between --- lines.');

  let metadata: unknown;
  try {
    const document = parseDocument(header[1]!, { schema: 'core', uniqueKeys: true, stringKeys: true });
    if (document.errors.length || document.warnings.length) throw new Error('Invalid YAML');
    metadata = document.toJS({ maxAliasCount: 0 });
  } catch {
    fail(source, 'invalid YAML frontmatter.');
  }
  if (!isRecord(metadata)) fail(source, 'frontmatter must be a mapping.');
  for (const key of Object.keys(metadata)) {
    if (!allowedFields.has(key)) fail(source, `unsupported metadata field "${key}".`);
  }
  if (!isIdentifier(metadata.name)) fail(source, 'name must be a lowercase kebab-case identifier (1-64 characters).');
  if (typeof metadata.description !== 'string' || !metadata.description.trim()) {
    fail(source, 'description must be a nonempty string.');
  }
  if (metadata.description.length > 1024) fail(source, 'description must not exceed 1024 characters.');

  const body = normalized.slice(header[0].length);
  if (!body.trim()) fail(source, 'Markdown body must not be empty.');
  const references: Record<ComponentKind, string[]> = { agents: [], skills: [], rules: [], harnesses: [] };
  for (const kind of componentKinds) {
    const values = metadata[kind];
    if (values === undefined) continue;
    if (!Array.isArray(values) || !values.every(isIdentifier) || new Set(values).size !== values.length) {
      fail(source, `${kind} must be a list of unique identifiers.`);
    }
    references[kind] = [...values].sort(compare);
  }

  const optional: { license?: string; compatibility?: string; metadata?: Record<string, string> } = {};
  for (const field of ['license', 'compatibility'] as const) {
    const value = metadata[field];
    if (value === undefined) continue;
    if (typeof value !== 'string' || !value.trim()) fail(source, `${field} must be a nonempty string.`);
    if (field === 'compatibility' && value.length > 500) fail(source, 'compatibility must not exceed 500 characters.');
    optional[field] = value;
  }
  if (metadata.metadata !== undefined) {
    if (!isRecord(metadata.metadata) || !Object.values(metadata.metadata).every((value) => typeof value === 'string')) {
      fail(source, 'metadata must map strings to strings.');
    }
    optional.metadata = Object.fromEntries(Object.entries(metadata.metadata).sort(([a], [b]) => compare(a, b))) as Record<string, string>;
  }
  return {
    name: metadata.name, description: metadata.description,
    body: body.endsWith('\n') ? body : `${body}\n`, source: source.path, references, ...optional,
  };
}

export function parseCore(sources: readonly CoreSource[]): CoreDefinition {
  const core: Record<ComponentKind, CoreComponent[]> = { agents: [], skills: [], rules: [], harnesses: [] };
  for (const source of sources) {
    if (!componentKinds.includes(source.kind)) fail(source, 'unknown component kind.');
    const component = parseSource(source);
    if (core[source.kind].some((entry) => entry.name === component.name)) {
      throw new Error(`Duplicate ${source.kind} name "${component.name}".`);
    }
    core[source.kind].push(component);
  }
  for (const kind of componentKinds) core[kind].sort((a, b) => compare(a.name, b.name));
  for (const kind of componentKinds) {
    for (const component of core[kind]) {
      for (const target of componentKinds) {
        for (const name of component.references[target]) {
          if (!core[target].some((entry) => entry.name === name)) {
            throw new Error(`${component.source}: unknown ${target} reference "${name}".`);
          }
        }
      }
    }
  }
  return core;
}
