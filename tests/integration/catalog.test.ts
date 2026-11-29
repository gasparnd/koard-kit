import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadBundledCore } from '../../src/core/catalog.js';
import { opencodeAdapter } from '../../src/adapters/opencode.js';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';

test('loads the real feature catalog with complete references and bounded verification', async () => {
  const core = await loadBundledCore();
  expect(core.agents.map((entry) => entry.name)).toEqual(['architect', 'developer', 'orchestrator', 'qa', 'reviewer']);
  expect(core.skills.map((entry) => entry.name)).toEqual(['delegation', 'odd', 'tdd']);
  expect(core.rules.map((entry) => entry.name)).toEqual(['engineering', 'git', 'security']);
  expect(core.harnesses.map((entry) => entry.name)).toEqual(['feature-development']);
  const all = [...core.agents, ...core.skills, ...core.rules, ...core.harnesses];
  for (const entry of all) {
    expect(entry.source).toMatch(/^core\//);
    expect(entry.license).toBe('MIT');
    expect(entry.body).not.toMatch(/gentle-ai review|Engram|CodeGraph|GENTLE_AI_|default_agent/);
  }
  for (const entry of [...core.skills, ...core.harnesses]) {
    expect(entry.description).toMatch(/^Trigger:/);
    expect(entry.metadata).toEqual({ author: 'koard-kit contributors', version: '0.1.0' });
  }
  for (const agent of core.agents) expect(agent.references.rules).toEqual(['engineering', 'git', 'security']);
  expect(core.rules.find((entry) => entry.name === 'engineering')!.body).toContain('one correction round');
  expect(core.rules.find((entry) => entry.name === 'engineering')!.body).toContain('If verification fails again, stop');
  expect(core.harnesses[0]!.body).toContain('one correction round');
  const generated = opencodeAdapter.generate(core, 'project');
  expect(generated.files).toHaveLength(9);
  expect(opencodeAdapter.generate(await loadBundledCore(), 'global')).toEqual(generated);
  for (const agent of core.agents.filter((entry) => entry.name !== 'orchestrator')) {
    expect(agent.references.agents).toEqual([]);
    expect(agent.references.harnesses).toEqual([]);
    expect(agent.body).toContain('Do not delegate.');
  }
  expect(core.agents.find((entry) => entry.name === 'orchestrator')!.references.agents).toEqual(['architect', 'developer', 'qa', 'reviewer']);
});

test('installs the bundled catalog in an isolated root and repeats without writing', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'koard-catalog-')));
  try {
    const input = { root, core: await loadBundledCore(), scope: 'project' as const, version: '0.1.0' };
    const prepared = await prepareOpenCodeInstallation(input);
    expect((await prepared.apply()).status).toBe('installed');
    for (const file of prepared.files) expect(await readFile(join(root, '.opencode', file.path), 'utf8')).toBe(file.content);
    expect((await (await prepareOpenCodeInstallation(input)).apply()).status).toBe('unchanged');
  } finally { await rm(root, { recursive: true, force: true }); }
});
