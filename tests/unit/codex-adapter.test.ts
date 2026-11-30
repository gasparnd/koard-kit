import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { loadBundledCore } from '../../src/core/catalog.js';
import { codexAdapter } from '../../src/adapters/codex.js';

describe('Codex project renderer', () => {
  it('renders an explicit orchestrator skill and four instruction-only specialist roles', async () => {
    const core = await loadBundledCore();
    const result = codexAdapter.generate(core, 'project');
    expect(result.files).toHaveLength(10);
    const get = (path: string) => result.files.find(file => file.path === path)!;
    const entry = get('.agents/skills/koard-orchestrator/SKILL.md');
    expect(parse(entry.content.split('---')[1]!)).toMatchObject({ name: 'koard-orchestrator' });
    expect(entry.content).toContain(core.agents.find(agent => agent.name === 'orchestrator')!.body);
    expect(entry.content).toContain('$koard-harness-feature-development');
    expect(parse(get('.agents/skills/koard-orchestrator/agents/openai.yaml').content))
      .toEqual({ policy: { allow_implicit_invocation: false } });
    for (const role of ['architect', 'developer', 'qa', 'reviewer']) {
      const file = get(`.codex/agents/koard-${role}.toml`);
      const fields = Object.fromEntries(file.content.trim().split('\n').map(line => {
        const [key, ...value] = line.split(' = ');
        return [key, JSON.parse(value.join(' = ')) as string];
      }));
      expect(fields.name).toBe(`koard-${role}`);
      expect(Object.keys(fields)).toEqual(['name', 'description', 'developer_instructions']);
      expect(fields.developer_instructions).toContain('Do not delegate');
      const agent = core.agents.find(agent => agent.name === role)!;
      expect(fields.developer_instructions).toContain(agent.body);
      for (const ruleName of agent.references.rules) {
        const rule = core.rules.find(rule => rule.name === ruleName)!;
        expect(fields.developer_instructions).toContain(rule.body);
        expect(file.sources).toContain(rule.source);
      }
    }
    expect(result.files.some(file => /AGENTS|config\.toml|orchestrator\.toml/.test(file.path))).toBe(false);
    expect(result.warnings.join(' ')).toContain('not native enforcement');
    expect(codexAdapter.capabilities('project').toolPermissions.status).toBe('unsupported');
    expect(codexAdapter.capabilities('project').installation.status).toBe('unsupported');
  });

  it('keeps lazy skills, harnesses and deterministic output without mutating Core', async () => {
    const core = await loadBundledCore();
    const before = JSON.stringify(core);
    const result = codexAdapter.generate(core, 'project');
    const reversed = { agents: [...core.agents].reverse(), skills: [...core.skills].reverse(),
      rules: [...core.rules].reverse(), harnesses: [...core.harnesses].reverse() };
    expect(codexAdapter.generate(reversed, 'project')).toEqual(result);
    expect(JSON.stringify(core)).toBe(before);
    for (const skill of core.skills) {
      expect(result.files.find(file => file.path === `.agents/skills/koard-${skill.name}/SKILL.md`)?.content).toContain(skill.body);
    }
    const orchestrator = result.files.find(file => file.path.endsWith('koard-orchestrator/SKILL.md'))!;
    for (const harness of core.harnesses) {
      expect(orchestrator.content).not.toContain(harness.body);
      expect(result.files.find(file => file.path === `.agents/skills/koard-harness-${harness.name}/SKILL.md`)?.content).toContain(harness.body);
    }
    expect(() => codexAdapter.generate(core, 'global')).toThrow('project');
  });

  it('rejects unsafe names, duplicate destinations, unknown roles and broken references', async () => {
    const core = await loadBundledCore();
    const agent = core.agents[0]!;
    for (const name of ['../escape', 'unknown-role']) {
      expect(() => codexAdapter.generate({ ...core, agents: [{ ...agent, name }] }, 'project')).toThrow();
    }
    expect(() => codexAdapter.generate({ ...core, agents: [...core.agents, agent] }, 'project')).toThrow('Duplicate');
    expect(() => codexAdapter.generate({ ...core, skills: [...core.skills, { ...core.skills[0]!, name: 'orchestrator' }] }, 'project')).toThrow('destination');
    expect(() => codexAdapter.generate({ ...core, agents: [{ ...agent, references: { ...agent.references, rules: ['missing'] } }] }, 'project')).toThrow('reference');
  });

  it('rejects cross-kind destinations and invalid names without mutation', async () => {
    const core = await loadBundledCore();
    for (const [name, message] of [
      ['', 'Invalid Codex component name.'],
      ['a'.repeat(65), 'Invalid Codex component name.'],
      ['harness-feature-development', 'Duplicate Codex skill destination.'],
    ]) {
      const input = { ...core, skills: [...core.skills, { ...core.skills[0]!, name: name! }] };
      const snapshot = structuredClone(input);
      expect(() => codexAdapter.generate(input, 'project')).toThrow(message);
      expect(input).toEqual(snapshot);
    }
  });
});
