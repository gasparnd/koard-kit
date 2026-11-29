import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { loadBundledCore } from '../../src/core/catalog.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';

test('bundled agents retain exact delegation boundaries and lazy skills', async () => {
  const core = await loadBundledCore();
  const generated = opencodeAdapter.generate(core, 'project');
  expect(opencodeAdapter.generate(core, 'global')).toEqual(generated);

  for (const agent of core.agents) {
    const file = generated.files.find(
      (entry) => entry.path === `agents/koard-${agent.name}.md`,
    )!;
    const header = parse(file.content.split('---')[1]!);
    const orchestrator = agent.name === 'orchestrator';

    expect(Object.keys(header).sort()).toEqual([
      'description', 'mode', 'permissions',
    ]);
    expect(header.mode).toBe(orchestrator ? 'primary' : 'subagent');
    expect(header.permissions).toEqual([
      { action: 'subagent', resource: '*', effect: 'deny' },
      ...(orchestrator
        ? ['architect', 'developer', 'qa', 'reviewer'].map((name) => ({
            action: 'subagent', resource: `koard-${name}`, effect: 'allow',
          }))
        : []),
    ]);
    for (const rule of core.rules) {
      expect(file.content.split(rule.body)).toHaveLength(2);
    }
    for (const entry of [...core.skills, ...core.harnesses]) {
      expect(file.content).not.toContain(entry.body);
    }
  }
});
