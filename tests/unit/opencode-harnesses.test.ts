import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { expect, test } from 'vitest';
import { parseCore } from '../../src/core/parse.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import type { CoreSource } from '../../src/core/types.js';

const sources: CoreSource[] = [
  { kind: 'harnesses', path: 'harnesses/feature-development.md', content: readFileSync(new URL('../fixtures/opencode/harnesses/feature-development.md', import.meta.url), 'utf8') },
  { kind: 'agents', path: 'agents/orchestrator.md', content: '---\nname: orchestrator\ndescription: Coordinate\nagents: [developer]\nharnesses: [feature-development]\n---\nCoordinate the task.\n' },
  { kind: 'agents', path: 'agents/developer.md', content: '---\nname: developer\ndescription: Implement\n---\nImplement the task.\n' },
  { kind: 'skills', path: 'skills/tdd/SKILL.md', content: '---\nname: tdd\ndescription: Test first\n---\nTDD BODY\n' },
];
const core = () => parseCore(sources);
const header = (content: string) => parse(content.split('---\n')[1]!);

test.each(['global', 'project'] as const)('renders a lazy harness skill with exact metadata and provenance: %s', (scope) => {
  const value = core();
  const result = opencodeAdapter.generate(value, scope);
  expect(result.files.map((file) => file.path)).toEqual(['agents/koard-developer.md', 'agents/koard-orchestrator.md', 'skills/koard-harness-feature-development/SKILL.md', 'skills/koard-tdd/SKILL.md']);
  const harness = result.files[2]!;
  expect(harness.sources).toEqual(['harnesses/feature-development.md']);
  expect(harness.content).toBe('---\nname: "koard-harness-feature-development"\ndescription: "Trigger: approved feature implementation. Guide scoped delivery with observable checks."\nlicense: "MIT"\nmetadata:\n  author: "koard-kit contributors"\n  version: "0.1.0"\n---\n'
    + value.harnesses[0]!.body
    + '\n## Harness contract\n\nFor the orchestrator: use this workflow only for the authorized task. Referenced agents are optional roles, not a required pipeline. This skill does not grant delegation permissions.\n\n## Core references\n\n- Agents: `koard-developer`, `koard-orchestrator`.\n- Skills: `koard-tdd`. Load a skill with the native skill tool only when needed.\n');
  expect(header(harness.content)).toEqual({ name: 'koard-harness-feature-development', description: value.harnesses[0]!.description, license: 'MIT', metadata: { author: 'koard-kit contributors', version: '0.1.0' } });
  expect(harness.content).toContain(value.harnesses[0]!.body);
  expect(harness.content).toContain('For the orchestrator: use this workflow only for the authorized task. Referenced agents are optional roles, not a required pipeline. This skill does not grant delegation permissions.');
  expect(harness.content).toContain('- Agents: `koard-developer`, `koard-orchestrator`.');
  expect(harness.content).toContain('- Skills: `koard-tdd`.');
  expect(harness.content).not.toContain('TDD BODY');
  const orchestrator = result.files[1]!;
  expect(orchestrator.content).toContain('- Harnesses: `koard-harness-feature-development`. Load the matching harness with the native skill tool only when the task calls for it; do not load every harness.');
  expect(orchestrator.content).not.toContain('## Activation Contract');
  expect(result.files[0]!.content).not.toContain('koard-harness');
  const previous = { ...value, harnesses: [], agents: value.agents.map((entry) => ({ ...entry, references: { ...entry.references, harnesses: [] } })) };
  const oldFiles = opencodeAdapter.generate(previous, scope).files;
  expect(result.files[0]).toEqual(oldFiles[0]);
  expect(result.files[3]).toEqual(oldFiles[2]);
  expect(header(orchestrator.content)).toEqual(header(oldFiles[1]!.content));
});

test('keeps output deterministic and inputs unchanged without traversing reciprocal references', () => {
  const value = core();
  const before = JSON.stringify(value);
  const result = opencodeAdapter.generate(value, 'project');
  expect(opencodeAdapter.generate(parseCore([...sources].reverse()), 'project')).toEqual(result);
  expect(JSON.stringify(value)).toBe(before);
});

test('rejects harness name collisions, duplicate names and native controls before returning output', () => {
  const value = core();
  expect(() => opencodeAdapter.generate({ ...value, skills: [...value.skills, { ...value.skills[0]!, name: 'harness-feature-development' }] }, 'project')).toThrow('Duplicate OpenCode skill destination.');
  expect(() => opencodeAdapter.generate({ ...value, harnesses: [...value.harnesses, ...value.harnesses] }, 'project')).toThrow('Duplicate OpenCode component name.');
  expect(() => opencodeAdapter.generate({ ...value, harnesses: [{ ...value.harnesses[0]!, name: '../escape' }] }, 'project')).toThrow('Invalid OpenCode component name.');
  expect(() => opencodeAdapter.generate({ ...value, harnesses: [{ ...value.harnesses[0]!, metadata: { 'opencode/autoinvoke': 'false' } }] }, 'project')).toThrow('Native OpenCode skill controls are not accepted in Core metadata.');
});

test('rejects missing harness targets and unsupported relationships without hidden expansion', () => {
  const value = core();
  expect(() => opencodeAdapter.generate({ ...value, harnesses: [] }, 'project')).toThrow('Missing harnesses reference "feature-development".');
  for (const kind of ['agents', 'skills'] as const) {
    const harness = { ...value.harnesses[0]!, references: { ...value.harnesses[0]!.references, [kind]: ['absent'] } };
    expect(() => opencodeAdapter.generate({ ...value, harnesses: [harness] }, 'project')).toThrow(`Missing ${kind} reference "absent".`);
  }
  for (const kind of ['skills', 'harnesses'] as const) {
    const entry = { ...value[kind][0]!, references: { ...value[kind][0]!.references, harnesses: ['feature-development'] } };
    expect(() => opencodeAdapter.generate({ ...value, [kind]: [entry] }, 'project')).toThrow('Harness references are only supported on the orchestrator.');
  }
  const specialist = { ...value.agents[0]!, references: { ...value.agents[0]!.references, harnesses: ['feature-development'] } };
  expect(() => opencodeAdapter.generate({ ...value, agents: [specialist, value.agents[1]!] }, 'project')).toThrow('Harness references are only supported on the orchestrator.');
  expect(() => opencodeAdapter.generate({ ...value, harnesses: [{ ...value.harnesses[0]!, references: { ...value.harnesses[0]!.references, rules: ['policy'] } }] }, 'project')).toThrow('Rule references are only supported on agents.');
});

test('preserves literal CRLF bodies and orders multiple lazy harnesses', () => {
  const extra: CoreSource = {
    kind: 'harnesses', path: 'harnesses/alpha.md',
    content: '\uFEFF---\r\nname: alpha\r\ndescription: Alpha\r\n---\r\n${literal}\r\n{{template}}\r\n---\r\n# Literal',
  };
  const value = parseCore([...sources, extra]);
  const withReferences = { ...value, agents: value.agents.map((entry) => entry.name === 'orchestrator'
    ? { ...entry, references: { ...entry.references, harnesses: ['feature-development', 'alpha'] } }
    : entry) };
  const result = opencodeAdapter.generate(withReferences, 'project');
  expect(opencodeAdapter.generate({ ...withReferences, agents: [...withReferences.agents].reverse(), harnesses: [...withReferences.harnesses].reverse() }, 'global')).toEqual(result);
  const harness = result.files.find((file) => file.path === 'skills/koard-harness-alpha/SKILL.md')!;
  expect(harness.content).toContain('${literal}\n{{template}}\n---\n# Literal\n\n## Harness contract\n');
  expect(harness.sources).toEqual(['harnesses/alpha.md']);
  const agent = result.files.find((file) => file.path === 'agents/koard-orchestrator.md')!;
  expect(agent.content).toContain('`koard-harness-alpha`, `koard-harness-feature-development`');
  expect(agent.content).not.toContain('${literal}');
});
