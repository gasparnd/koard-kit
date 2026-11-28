import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import { parseCore } from '../../src/core/parse.js';
import type { CoreSource } from '../../src/core/types.js';

const sources: CoreSource[] = [
  ...['authorization', 'test-discipline'].map((name): CoreSource => ({
    kind: 'rules', path: `rules/${name}.md`,
    content: readFileSync(new URL(`../fixtures/opencode/rules/${name}.md`, import.meta.url), 'utf8'),
  })),
  { kind: 'rules', path: 'rules/unused.md', content: '---\nname: unused\ndescription: Not selected\n---\nUNSELECTED RULE\n' },
  { kind: 'agents', path: 'agents/developer.md', content: '---\nname: developer\ndescription: Developer\nrules: [test-discipline, authorization]\n---\nOwn prompt.\n' },
  { kind: 'agents', path: 'agents/reviewer.md', content: '---\nname: reviewer\ndescription: Reviewer\n---\nReview only.\n' },
];

test.each(['project', 'global'] as const)('embeds only direct rules once with stable bytes and provenance: %s', (scope) => {
  const core = parseCore(sources);
  const before = JSON.stringify(core);
  const result = opencodeAdapter.generate(core, scope);
  const rules = core.rules.filter((rule) => rule.name !== 'unused');
  expect(result.files).toHaveLength(2);
  expect(result.files[0]).toEqual({
    path: 'agents/koard-developer.md',
    sources: ['agents/developer.md', 'rules/authorization.md', 'rules/test-discipline.md'],
    content: '---\ndescription: "Developer"\nmode: "subagent"\npermissions:\n  - action: "subagent"\n    resource: "*"\n    effect: "deny"\n---\nOwn prompt.\n\n## Delegation\n\nDo not delegate. Complete the assigned scope and report back to the orchestrator.\n'
      + rules.map((rule) => `\n<!-- koard-kit:rule:${rule.name}:start -->\n${rule.body}<!-- koard-kit:rule:${rule.name}:end -->\n`).join(''),
  });
  const withoutRules = { ...core, rules: [], agents: core.agents.map((agent) => ({ ...agent, references: { ...agent.references, rules: [] } })) };
  expect(result.files[1]).toEqual(opencodeAdapter.generate(withoutRules, scope).files[1]);
  expect(JSON.stringify(result)).not.toContain('UNSELECTED RULE');
  expect(opencodeAdapter.generate({ ...core, rules: [...core.rules].reverse(), agents: core.agents.map((agent) => ({ ...agent, references: { ...agent.references, rules: [...agent.references.rules].reverse() } })) }, scope)).toEqual(result);
  expect(JSON.stringify(core)).toBe(before);
});

test('fails before returning output for unknown, duplicate or unsafe rules', () => {
  const core = parseCore(sources);
  expect(() => opencodeAdapter.generate({ ...core, rules: [] }, 'project')).toThrow('Missing rules reference "authorization".');
  expect(() => opencodeAdapter.generate({ ...core, rules: [...core.rules, core.rules[0]!] }, 'project')).toThrow('Duplicate OpenCode component name.');
  expect(() => opencodeAdapter.generate({ ...core, rules: [{ ...core.rules[0]!, name: '../escape' }, ...core.rules.slice(1)] }, 'project')).toThrow('Invalid OpenCode component name.');
});

test('rejects rule relationships and skill rule references instead of silently expanding them', () => {
  const core = parseCore(sources);
  for (const kind of ['agents', 'skills', 'rules', 'harnesses'] as const) {
    const rule = { ...core.rules[0]!, references: { ...core.rules[0]!.references, [kind]: ['authorization'] } };
    expect(() => opencodeAdapter.generate({ ...core, rules: [rule, ...core.rules.slice(1)] }, 'project')).toThrow('OpenCode rule bodies must be standalone.');
  }
  expect(() => opencodeAdapter.generate({ ...core, skills: [{ ...core.agents[0]!, name: 'workflow' }] }, 'project')).toThrow('Rule references are only supported on agents.');
});

test('preserves literal rule bodies without template evaluation or delegation changes', () => {
  const core = parseCore(sources);
  const literal = '## Literal\n\n{{example}}\n---\nmode: primary\n';
  const result = opencodeAdapter.generate({ ...core, rules: core.rules.map((rule) => ({ ...rule, body: literal })) }, 'project');
  expect(result.files[0]!.content).toContain(literal);
  expect(result.files[0]!.content).not.toContain('effect: "allow"');
  expect(opencodeAdapter.capabilities('project').rules.status).toBe('unverified');
});

test('normalizes source newlines without evaluating literal rule text', () => {
  const core = parseCore([
    { kind: 'agents', path: 'a.md', content: '---\nname: developer\ndescription: Developer\nrules: [literal]\n---\nOwn' },
    { kind: 'rules', path: 'r.md', content: '---\r\nname: literal\r\ndescription: Literal\r\n---\r\n{{include}}\r\n---\r\n  tail  ' },
  ]);
  const before = JSON.stringify(core);
  for (const scope of ['project', 'global'] as const) {
    const file = opencodeAdapter.generate(core, scope).files[0]!;
    expect(file.sources).toEqual(['a.md', 'r.md']);
    expect(file.content.endsWith('\n<!-- koard-kit:rule:literal:start -->\n{{include}}\n---\n  tail  \n<!-- koard-kit:rule:literal:end -->\n')).toBe(true);
  }
  expect(JSON.stringify(core)).toBe(before);
});
