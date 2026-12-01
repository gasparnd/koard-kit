import { expect, test } from 'vitest';
import { loadBundledCore } from '../../src/core/catalog.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import { claudeAdapter } from '../../src/adapters/claude.js';
import { codexAdapter } from '../../src/adapters/codex.js';

test.each([opencodeAdapter, claudeAdapter, codexAdapter])('$id keeps complete inline references and standalone bodies', async adapter => {
  const core = await loadBundledCore();
  const orchestrator = core.agents.find(entry => entry.name === 'orchestrator')!;
  expect(orchestrator.references.skills).toEqual(core.skills.map(entry => entry.name));
  expect(orchestrator.references.harnesses).toEqual(core.harnesses.map(entry => entry.name));
  const files = adapter.generate(core, 'project').files;
  expect(files).toHaveLength(adapter.id === 'codex' ? 21 : 20);
  for (const entry of [...core.skills, ...core.harnesses]) {
    const matches = files.filter(file => file.content.includes(entry.body));
    expect(matches).toHaveLength(1);
    expect(matches[0]!.path).toMatch(/SKILL\.md$/);
    expect(matches[0]!.path).not.toContain('koard-orchestrator');
  }
});
