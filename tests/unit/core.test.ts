import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseCore } from '../../src/core/parse.js';
import { componentKinds } from '../../src/core/types.js';
import type { CoreSource } from '../../src/core/types.js';

const fixturePaths = [
  'agents/developer.md', 'skills/tdd/SKILL.md',
  'rules/engineering.md', 'harnesses/feature-development.md',
];
const fixtures: CoreSource[] = fixturePaths.map((path, index) => ({
  kind: componentKinds[index]!, path,
  content: readFileSync(new URL(`../fixtures/core/${path}`, import.meta.url), 'utf8'),
}));

function source(frontmatter: string, body = '# Role\n\nTask instructions.\n'): CoreSource {
  return { kind: 'agents', path: 'agents/example.md', content: `---\n${frontmatter}\n---\n${body}` };
}

test('parses all four Markdown component kinds and retains skill metadata', () => {
  const core = parseCore(fixtures);
  expect(componentKinds.map((kind) => core[kind].map((entry) => entry.name))).toEqual([
    ['developer'], ['tdd'], ['engineering'], ['feature-development'],
  ]);
  expect(core.agents[0]?.references).toEqual({
    agents: [], skills: ['tdd'], rules: ['engineering'], harnesses: ['feature-development'],
  });
  expect(core.skills[0]?.metadata).toEqual({ author: 'koard-kit contributors', version: '0.1.0' });
  expect(core.skills[0]?.license).toBe('MIT');
  expect(core.agents[0]?.body).toContain('# Fixture role\n');
});

test('normalizes input order, references and CRLF without losing Markdown indentation', () => {
  const first = source('name: zebra\ndescription: Example', '    indented code\n');
  const second = source('name: alpha\ndescription: Example\nagents: [zebra]');
  const windows = { ...first, content: '\uFEFF' + first.content.replaceAll('\n', '\r\n') };
  expect(parseCore([windows, second])).toEqual(parseCore([second, first]));
  expect(parseCore([first]).agents[0]?.body).toBe('    indented code\n');
  const graph = source('name: root\ndescription: Example\nagents: [zebra, alpha]');
  expect(parseCore([first, second, graph]).agents.find((entry) => entry.name === 'root')?.references.agents)
    .toEqual(['alpha', 'zebra']);
});

test('does not expand mutually referring agents and harnesses', () => {
  const core = parseCore(fixtures);
  expect(core.agents[0]?.references.harnesses).toEqual(['feature-development']);
  expect(core.harnesses[0]?.references.agents).toEqual(['developer']);
});

test.each(componentKinds)('rejects a missing %s reference', (kind) => {
  expect(() => parseCore([source(`name: example\ndescription: Example\n${kind}: [missing]`)]))
    .toThrow(`agents/example.md: unknown ${kind} reference "missing".`);
});

test('rejects duplicate names within a component kind', () => {
  expect(() => parseCore([fixtures[0]!, ...fixtures])).toThrow('Duplicate agents name "developer".');
});

test.each([
  ['description: Example', 'name must be a lowercase kebab-case identifier (1-64 characters).'],
  ['name: Invalid_Name\ndescription: Example', 'name must be a lowercase kebab-case identifier (1-64 characters).'],
  ['name: example\ndescription: 12', 'description must be a nonempty string.'],
  ['name: example\ndescription: Example\nskills: tdd', 'skills must be a list of unique identifiers.'],
  ['name: example\ndescription: Example\nskills: [tdd, tdd]', 'skills must be a list of unique identifiers.'],
  ['name: example\ndescription: Example\nskills: [../tdd]', 'skills must be a list of unique identifiers.'],
  ['name: example\ndescription: Example\nmodel: fixed-model', 'unsupported metadata field "model".'],
  ['name: example\ndescription: Example\ninclude: rules/engineering.md', 'unsupported metadata field "include".'],
  ['name: example\ndescription: Example\nmetadata: {version: 1}', 'metadata must map strings to strings.'],
])('rejects malformed metadata: %s', (frontmatter, message) => {
  expect(() => parseCore([source(frontmatter)])).toThrow(`agents/example.md: ${message}`);
});

test.each([
  'name: example\nname: duplicate\ndescription: Example',
  'name: [broken\ndescription: Example',
  'name: example\ndescription: !custom Example',
  'name: &name example\ndescription: *name',
])('rejects invalid or unsupported YAML without exposing the document', (frontmatter) => {
  expect(() => parseCore([source(frontmatter)])).toThrow('agents/example.md: invalid YAML frontmatter.');
});

test('rejects missing fences and empty instructions', () => {
  expect(() => parseCore([{ kind: 'rules', path: 'rules/example.md', content: '# No metadata' }]))
    .toThrow('rules/example.md: expected YAML frontmatter between --- lines.');
  expect(() => parseCore([source('name: example\ndescription: Example', ' \n')]))
    .toThrow('agents/example.md: Markdown body must not be empty.');
});
