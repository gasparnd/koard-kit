import { expect, test } from 'vitest';
import { loadBundledCore } from '../../src/core/catalog.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import { claudeAdapter } from '../../src/adapters/claude.js';
import { codexAdapter } from '../../src/adapters/codex.js';

test.each(['architecture', 'testing', 'dependencies', 'errors', 'maintainability'])('%s is composed once into every role across providers', async name => {
  const core = await loadBundledCore();
  const rule = core.rules.find(entry => entry.name === name);
  expect(rule).toBeDefined();
  expect(rule!.references).toEqual({ agents: [], skills: [], rules: [], harnesses: [] });
  for (const adapter of [opencodeAdapter, claudeAdapter, codexAdapter]) {
    const generated = adapter.generate(core, 'project');
    expect(generated.files).toHaveLength(adapter.id === 'codex' ? 21 : 20);
    for (const agent of core.agents) {
      expect(agent.references.rules).toContain(name);
      const file = generated.files.find(entry => entry.sources.includes(agent.source))!;
      const body = file.path.endsWith('.toml')
        ? JSON.parse(file.content.split('\n').find(line => line.startsWith('developer_instructions = '))!.slice('developer_instructions = '.length)) as string
        : file.content;
      expect(body.split(rule!.body)).toHaveLength(2);
      expect(file.sources.filter(source => source === rule!.source)).toHaveLength(1);
      expect(body).toContain('<!-- koard-kit:rule:' + name + ':start -->');
    }
  }
});
