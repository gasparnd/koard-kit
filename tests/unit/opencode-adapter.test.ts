import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { expect, test } from 'vitest';
import { createDefaultAdapterRegistry } from '../../src/adapters/index.js';
import { openCodeRoot, opencodeAdapter } from '../../src/adapters/opencode.js';
import { parseCore } from '../../src/core/parse.js';
import type { CoreSource } from '../../src/core/types.js';

const roles = ['orchestrator', 'architect', 'developer', 'qa', 'reviewer'];
const sources: CoreSource[] = roles.map((name) => ({ kind: 'agents', path: `agents/${name}.md`,
  content: `---\nname: ${name}\ndescription: Fixture ${name}\n${name === 'orchestrator' ? 'agents: [reviewer, developer, qa, architect]\nskills: [tdd]\n' : ''}---\n# Fixture\n\n${name === 'orchestrator' ? 'Coordinate the approved task.' : 'Complete the assigned task.'}\n` }));
sources.push({ kind: 'skills', path: 'skills/tdd/SKILL.md', content: '---\nname: tdd\ndescription: "Trigger: behavior changes. Test first."\nlicense: MIT\nmetadata:\n  version: "0.1.0"\n  author: koard-kit contributors\n---\n# Fixture workflow\n\nObserve a failing test before implementing the behavior.\n' });
const core = () => parseCore(sources);
const metadata = (content: string) => parse(content.split('---\n')[1]!);

test.each(['project', 'global'] as const)('renders exact native bytes and provenance for %s', (scope) => {
  const result = opencodeAdapter.generate(core(), scope);
  expect(result.files.map((file) => file.path)).toEqual([
    'agents/koard-architect.md', 'agents/koard-developer.md', 'agents/koard-orchestrator.md',
    'agents/koard-qa.md', 'agents/koard-reviewer.md', 'skills/koard-tdd/SKILL.md',
  ]);
  expect(result.files.find((file) => file.path === 'agents/koard-orchestrator.md')).toEqual({
    path: 'agents/koard-orchestrator.md', sources: ['agents/orchestrator.md'],
    content: readFileSync(new URL('../fixtures/opencode/orchestrator.md', import.meta.url), 'utf8'),
  });
  expect(result.files.find((file) => file.path === 'skills/koard-tdd/SKILL.md')?.content)
    .toBe(readFileSync(new URL('../fixtures/opencode/tdd.md', import.meta.url), 'utf8'));
  expect(result.warnings).toContain('OpenCode V2 discovery and permission enforcement have not been runtime-verified.');
});

test('only the orchestrator may delegate to referenced kit specialists', () => {
  const agents = opencodeAdapter.generate(core(), 'project').files.filter((file) => file.path.startsWith('agents/'));
  expect(agents).toHaveLength(5);
  for (const file of agents) {
    const header = metadata(file.content);
    const orchestrator = file.path === 'agents/koard-orchestrator.md';
    expect(header.mode).toBe(orchestrator ? 'primary' : 'subagent');
    expect(header.permissions[0]).toEqual({ action: 'subagent', resource: '*', effect: 'deny' });
    expect(header.permissions.slice(1)).toEqual(orchestrator ? ['architect', 'developer', 'qa', 'reviewer'].map((role) =>
      ({ action: 'subagent', resource: `koard-${role}`, effect: 'allow' })) : []);
    expect(Object.keys(header).sort()).toEqual(['description', 'mode', 'permissions']);
    expect(file.content).toContain(orchestrator ? 'Work inline by default.' : 'Do not delegate.');
    expect(file.content).not.toContain('Observe a failing test');
  }
});

test('is deterministic without mutating input or widening permissions for unrelated roles', () => {
  const value = core();
  const before = JSON.stringify(value);
  const result = opencodeAdapter.generate(value, 'project');
  expect(opencodeAdapter.generate({ ...value, agents: [...value.agents].reverse() }, 'project')).toEqual(result);
  expect(JSON.stringify(value)).toBe(before);
  const isolated = parseCore([{ ...sources[0]!, content: '---\nname: orchestrator\ndescription: Alone\n---\nWork inline.\n' }]);
  expect(metadata(opencodeAdapter.generate(isolated, 'project').files[0]!.content).permissions).toHaveLength(1);
});

test('requires explicit roots and registers without changing existing registry behavior', () => {
  expect(createDefaultAdapterRegistry().get('opencode')).toBe(opencodeAdapter);
  expect(openCodeRoot('project', { project: resolve('virtual-project') })).toBe(resolve('virtual-project/.opencode'));
  expect(openCodeRoot('global', { globalConfig: resolve('custom-config/opencode') })).toBe(resolve('custom-config/opencode'));
  expect(() => openCodeRoot('global', {})).toThrow();
  expect(() => openCodeRoot('project', { project: 'relative' })).toThrow();
});

test.each(['rules', 'harnesses'] as const)('rejects unsupported %s without partial generation', (kind) => {
  const component = core().skills[0]!;
  expect(() => opencodeAdapter.generate({ ...core(), [kind]: [component] }, 'project')).toThrow('Rule and harness rendering is not implemented.');
});

test('rejects unknown roles, unsafe names, duplicate outputs and missing references', () => {
  const value = core();
  expect(() => opencodeAdapter.generate({ ...value, agents: [{ ...value.agents[0]!, name: 'build' }] }, 'project')).toThrow();
  for (const name of ['../escape', '', 'INVALID']) {
    expect(() => opencodeAdapter.generate({ ...value, skills: [{ ...value.skills[0]!, name }] }, 'project')).toThrow();
  }
  expect(() => opencodeAdapter.generate({ ...value, skills: [...value.skills, ...value.skills] }, 'project')).toThrow();
  expect(() => opencodeAdapter.generate({ ...value, skills: [] }, 'project')).toThrow();
  expect(() => opencodeAdapter.generate({ ...value, skills: [{ ...value.skills[0]!, metadata: { 'opencode/autoinvoke': 'true' } }] }, 'project')).toThrow();
});

test('reports unsupported installation and unverified runtime capabilities', () => {
  for (const scope of ['project', 'global'] as const) {
    const caps = opencodeAdapter.capabilities(scope);
    expect(caps.installation.status).toBe('unsupported');
    expect(caps.rules.status).toBe('unsupported');
    expect(caps.hooks.status).toBe('unsupported');
    for (const key of ['customAgents', 'skills', 'subagents', 'nativeDelegation', 'toolPermissions'] as const) expect(caps[key].status).toBe('unverified');
  }
});
