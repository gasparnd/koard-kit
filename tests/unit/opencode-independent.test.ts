import { createHash } from 'node:crypto';
import { parse } from 'yaml';
import { expect, test } from 'vitest';
import { opencodeAdapter as adapter, openCodeRoot } from '../../src/adapters/opencode.js';
import { createDefaultAdapterRegistry } from '../../src/adapters/index.js';
import type { CoreComponent, CoreDefinition } from '../../src/core/types.js';

const component = (name: string): CoreComponent => ({ name, description: 'Quote: "x"\n---\nmode: primary\npermissions: []', body: 'PRIVATE BODY', source: name + '.md', references: { agents: [], skills: [], rules: [], harnesses: [] } });
const core = (): CoreDefinition => ({ agents: ['orchestrator', 'architect', 'developer', 'qa', 'reviewer'].map(component), skills: [component('workflow')], rules: [], harnesses: [] });
const header = (text: string) => parse(/^---\n([\s\S]*?)\n---\n/.exec(text)![1]!);
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const reject = (value: CoreDefinition, message: string) => {
  const before = hash(value);
  expect(() => adapter.generate(value, 'project')).toThrowError(new Error(message));
  expect(hash(value)).toBe(before);
};

test('isolated V2 policies, hostile YAML, stable bytes and lazy references', () => {
  const initial = core();
  const value = { ...initial, agents: [{ ...initial.agents[0]!, references: { agents: ['reviewer', 'orchestrator', 'qa', 'reviewer'], skills: ['workflow'], rules: [], harnesses: [] } }, ...initial.agents.slice(1)] };
  const before = hash(value);
  const result = adapter.generate(value, 'project');
  expect(adapter.generate(value, 'global')).toEqual(result);
  expect(adapter.generate({ ...value, agents: [...value.agents].reverse() }, 'project')).toEqual(result);
  expect(hash(value)).toBe(before);
  expect(result.files.map(f => f.path)).toEqual(['agents/koard-architect.md', 'agents/koard-developer.md', 'agents/koard-orchestrator.md', 'agents/koard-qa.md', 'agents/koard-reviewer.md', 'skills/koard-workflow/SKILL.md']);
  for (const file of result.files.filter(f => f.path.startsWith('agents/'))) {
    const h = header(file.content);
    const main = file.path.includes('orchestrator');
    expect(Object.keys(h)).toEqual(['description', 'mode', 'permissions']);
    expect(h.description).toBe(value.agents[0]!.description);
    expect(h.mode).toBe(main ? 'primary' : 'subagent');
    expect(h.permissions).toEqual([{ action: 'subagent', resource: '*', effect: 'deny' }, ...(main ? ['qa', 'reviewer'].map(n => ({ action: 'subagent', resource: `koard-${n}`, effect: 'allow' })) : [])]);
    expect(file.sources).toEqual([file.path.slice(13)]);
    if (main) expect(file.content).toContain('`koard-workflow`. Load a skill with the native skill tool only when needed.');
    expect(file.content.match(/PRIVATE BODY/g)).toHaveLength(1);
  }
});

test('portable metadata round trips and native controls fail closed', () => {
  const value = core();
  const skill = { ...component('workflow'), license: 'MIT', compatibility: 'Node 24', metadata: { z: 'false', a: 'x:\n---\nmodel: evil' } };
  const input = { ...value, skills: [skill] };
  const output = adapter.generate(input, 'project');
  expect(header(output.files.at(-1)!.content)).toEqual({ name: 'koard-workflow', description: skill.description, license: 'MIT', compatibility: 'Node 24', metadata: skill.metadata });
  expect(adapter.generate({ ...input, skills: [{ ...skill, metadata: { a: skill.metadata.a, z: 'false' } }] }, 'project')).toEqual(output);
  reject({ ...input, skills: [{ ...skill, metadata: { 'opencode/autoinvoke': 'false' } }] }, 'Native OpenCode skill controls are not accepted in Core metadata.');
});

test('rejection is exact and preserves inputs', () => {
  const value = core();
  for (const name of ['', '../escape', 'a/b', 'UPPER', 'a--b', 'a'.repeat(65)]) reject({ ...value, skills: [component(name)] }, 'Invalid OpenCode component name.');
  expect(adapter.generate({ ...value, skills: [component('a'.repeat(64))] }, 'project').files.at(-1)!.path).toBe(`skills/koard-${'a'.repeat(64)}/SKILL.md`);
  reject({ ...value, skills: [component('x'), component('x')] }, 'Duplicate OpenCode component name.');
  reject({ ...value, agents: [component('external')] }, 'Unsupported OpenCode role "external".');
  reject({ ...value, harnesses: [component('unsupported')] }, 'Harness rendering is not implemented.');
  reject({ ...value, skills: [{ ...component('x'), references: { agents: [], skills: [], rules: [], harnesses: ['missing'] } }] }, 'Harness rendering is not implemented.');
  reject({ ...value, skills: [{ ...component('x'), references: { agents: [], skills: [], rules: ['missing'], harnesses: [] } }] }, 'Rule references are only supported on agents.');
  reject({ ...value, agents: [{ ...component('orchestrator'), references: { agents: ['missing'], skills: [], rules: [], harnesses: [] } }] }, 'Missing agents reference "missing".');
  expect(adapter.generate({ agents: [], skills: [], rules: [], harnesses: [] }, 'project').files).toEqual([]);
});

test('examples use explicit roots, registry and honest capabilities', () => {
  expect(createDefaultAdapterRegistry().get('opencode')).toBe(adapter);
  expect(createDefaultAdapterRegistry().list().map(a => a.id)).toEqual(['opencode']);
  expect(openCodeRoot('project', { project: '/isolated/project' })).toBe('/isolated/project/.opencode');
  expect(openCodeRoot('global', { globalConfig: '/isolated/config/opencode' })).toBe('/isolated/config/opencode');
  for (const root of [undefined, '', 'relative', '/a/../b', '/a\n']) expect(() => openCodeRoot('global', root === undefined ? {} : { globalConfig: root })).toThrowError(new Error('Expected an explicit normalized absolute root.'));
  for (const scope of ['project', 'global'] as const) for (const cap of Object.values(adapter.capabilities(scope))) expect(['unverified', 'unsupported']).toContain(cap.status);
});

test('independent skill golden for both scopes', () => {
  const input = { agents: [], skills: [{ ...component('x'), description: 'Example', body: 'Body' }], rules: [], harnesses: [] };
  for (const scope of ['project', 'global'] as const) expect(adapter.generate(input, scope).files).toEqual([{
    path: 'skills/koard-x/SKILL.md', sources: ['x.md'],
    content: '---\nname: "koard-x"\ndescription: "Example"\n---\nBody\n',
  }]);
});
