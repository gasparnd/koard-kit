import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { loadBundledCore } from '../../src/core/catalog.js';
import { claudeAdapter } from '../../src/adapters/claude.js';
import { createDefaultAdapterRegistry } from '../../src/adapters/index.js';

function header(content: string) { return parse(content.split('---\n')[1]!); }

test('denies Agent when the orchestrator references no specialists', async () => {
  const core = await loadBundledCore();
  const input = { ...core, agents: core.agents.map(agent => agent.name === 'orchestrator'
    ? { ...agent, references: { ...agent.references, agents: [] } } : agent) };
  const file = claudeAdapter.generate(input, 'project').files.find(file =>
    file.path === '.claude/agents/koard-orchestrator.md')!;
  expect(header(file.content).disallowedTools).toEqual(['Agent']);
  expect(header(file.content).tools).toBeUndefined();
});

test('renders twenty project files with main-thread delegation and specialist denial', async () => {
  const core = await loadBundledCore();
  const result = claudeAdapter.generate(core, 'project');
  expect(result.files.map(file => file.path)).toEqual([
    ...['architect', 'developer', 'orchestrator', 'qa', 'reviewer'].map(role => `.claude/agents/koard-${role}.md`),
    ...['architecture', 'clean-code', 'code-review', 'debugging', 'delegation', 'harness-bug-fixing', 'harness-feature-development', 'harness-refactoring', 'odd', 'planning', 'refactoring', 'security', 'system-design', 'tdd', 'testing'].map(name => `.claude/skills/koard-${name}/SKILL.md`),
  ]);
  for (const agent of core.agents) {
    const file = result.files.find(file => file.path === `.claude/agents/koard-${agent.name}.md`)!;
    const fields = header(file.content);
    expect(fields.name).toBe(`koard-${agent.name}`);
    expect(file.content).toContain(agent.body);
    expect(file.sources).toEqual([agent.source, ...[...agent.references.rules].sort().map(name => core.rules.find(rule => rule.name === name)!.source)]);
    for (const name of agent.references.rules) expect(file.content).toContain(core.rules.find(rule => rule.name === name)!.body);
    if (agent.name === 'orchestrator') {
      expect(fields.tools).toEqual(['Agent(koard-architect, koard-developer, koard-qa, koard-reviewer)', 'Read', 'Glob', 'Grep', 'Edit', 'Write', 'Bash', 'Skill', 'AskUserQuestion']);
      expect(file.content).toContain('claude --agent koard-orchestrator');
      expect(file.content).toContain('stop and report');
    } else {
      expect(fields.disallowedTools).toEqual(['Agent']);
      expect(fields.tools).toBeUndefined();
    }
    expect(Object.keys(fields).sort()).toEqual(['name', 'description', agent.name === 'orchestrator' ? 'tools' : 'disallowedTools'].sort());
  }
  expect(result.warnings.join(' ')).toContain('ignored when invoked as a subagent');
  expect(result.warnings.join(' ')).toContain('not been verified');
  expect(claudeAdapter.capabilities('project').toolPermissions.status).toBe('unverified');
  expect(claudeAdapter.capabilities('project').installation.status).toBe('supported');
  expect(createDefaultAdapterRegistry().list().map(adapter => adapter.id)).toEqual(['claude', 'codex', 'opencode']);
});

test('preserves literal content and lazy references without mutating Core', async () => {
  const bundled = await loadBundledCore();
  const core = { ...bundled, skills: [{ ...bundled.skills[0]!, description: 'Quotes: "yes"\nnext',
    body: 'Literal: ${VALUE}\n---\nUnicode café\n' }, ...bundled.skills.slice(1)] };
  const before = structuredClone(core);
  const result = claudeAdapter.generate(core, 'project');
  const orchestrator = result.files.find(file => file.path.endsWith('koard-orchestrator.md'))!;
  for (const entry of [...core.skills, ...core.harnesses]) {
    const prefix = core.harnesses.includes(entry) ? 'koard-harness-' : 'koard-';
    const file = result.files.find(file => file.path.endsWith(`${prefix}${entry.name}/SKILL.md`))!;
    expect(header(file.content)).toEqual({ name: `${prefix}${entry.name}`, description: entry.description });
    expect(file.content).toContain(entry.body);
    expect(file.sources).toEqual([entry.source]);
    expect(orchestrator.content).toContain(prefix + entry.name);
    expect(orchestrator.content).not.toContain(entry.body);
  }
  expect(core).toEqual(before);
  expect(claudeAdapter.generate({ agents: [...core.agents].reverse(), skills: [...core.skills].reverse(),
    rules: [...core.rules].reverse(), harnesses: [...core.harnesses].reverse() }, 'project')).toEqual(result);
});

test('rejects unsafe names, destinations, unknown roles and missing references', async () => {
  const core = await loadBundledCore();
  for (const name of ['', '../escape', 'a'.repeat(65), 'harness-feature-development']) {
    expect(() => claudeAdapter.generate({ ...core, skills: [...core.skills, { ...core.skills[0]!, name }] }, 'project')).toThrow();
  }
  expect(() => claudeAdapter.generate({ ...core, agents: [...core.agents, core.agents[0]!] }, 'project')).toThrow('Duplicate');
  expect(() => claudeAdapter.generate({ ...core, agents: [{ ...core.agents[0]!, name: 'unknown' }] }, 'project')).toThrow('role');
  for (const kind of ['agents', 'skills', 'rules', 'harnesses'] as const) {
    expect(() => claudeAdapter.generate({ ...core, agents: [{ ...core.agents[0]!,
      references: { ...core.agents[0]!.references, [kind]: ['missing'] } }] }, 'project')).toThrow('reference');
  }
  expect(() => claudeAdapter.generate(core, 'global')).toThrow('project');
  expect(Object.values(claudeAdapter.capabilities('global')).every(cap => cap.status === 'unsupported')).toBe(true);
});
