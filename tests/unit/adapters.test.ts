import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { ProviderAdapter, ProviderCapabilities } from '../../src/adapters/adapter.js';
import { createAdapterRegistry } from '../../src/adapters/registry.js';
import { parseCore } from '../../src/core/parse.js';
import { createDefaultAdapterRegistry } from '../../src/adapters/index.js';

test('registers Codex project lifecycle without removing OpenCode', () => {
  const registry = createDefaultAdapterRegistry();
  expect(registry.list().map(adapter => adapter.id)).toEqual(['claude', 'codex', 'opencode']);
  expect(registry.get('codex').capabilities('project').installation.status).toBe('supported');
  expect(registry.get('codex').capabilities('global').installation.status).toBe('unsupported');
  expect(registry.get('codex').capabilities('project').nativeDelegation.status).toBe('unverified');
});

function fixtureAdapter(id: string): ProviderAdapter {
  return {
    id, name: `Fixture ${id}`,
    capabilities: (scope): ProviderCapabilities => ({
      installation: { status: scope === 'project' ? 'supported' : 'unsupported', reason: 'Fixture supports project scope only.' },
      customAgents: { status: 'unsupported', reason: 'Fixture does not render agents.' },
      skills: { status: 'unsupported', reason: 'Fixture does not render skills.' },
      subagents: { status: 'unverified', reason: 'No native runtime is exercised.' },
      nativeDelegation: { status: 'unverified', reason: 'No native runtime is exercised.' },
      rules: { status: 'supported', reason: 'Fixture renders rule bodies.' },
      hooks: { status: 'unsupported', reason: 'No hooks in this fixture.' },
      toolPermissions: { status: 'unverified', reason: 'No native runtime is exercised.' },
    }),
    generate(core, scope) {
      if (scope !== 'project') return { files: [], warnings: ['Global scope is unsupported by this fixture.'] };
      return {
        files: core.rules.map((rule) => ({ path: `.fixture/${rule.name}.md`, content: rule.body, sources: [rule.source] })),
        warnings: [],
      };
    },
  };
}

test('registers new adapter IDs without changing existing adapters or the wizard', () => {
  const original = fixtureAdapter('original');
  const added = fixtureAdapter('new-tool');
  const registry = createAdapterRegistry([original, added]);
  expect(registry.get('new-tool')).toBe(added);
  expect(registry.get('original')).toBe(original);
  expect(registry.list().map((adapter) => adapter.id)).toEqual(['new-tool', 'original']);
});

test('rejects duplicate adapter IDs instead of silently replacing an adapter', () => {
  expect(() => createAdapterRegistry([fixtureAdapter('same'), fixtureAdapter('same')]))
    .toThrow('Duplicate adapter "same".');
});

test('rejects blank adapter IDs', () => {
  expect(() => createAdapterRegistry([fixtureAdapter(' ')]))
    .toThrow('Adapter ID must be a nonempty trimmed string.');
});

test('reports unknown adapters without falling back to another tool', () => {
  expect(() => createAdapterRegistry([fixtureAdapter('known')]).get('missing'))
    .toThrow('Unknown adapter "missing".');
});

test('keeps the registry independent from mutations of input and returned lists', () => {
  const original = fixtureAdapter('original');
  const input = [original];
  const registry = createAdapterRegistry(input);
  input.push(fixtureAdapter('later'));
  const result = registry.list() as ProviderAdapter[];
  result.length = 0;
  expect(registry.list()).toEqual([original]);
});

test('declares capability status and reasons separately for each scope', () => {
  const adapter = createAdapterRegistry([fixtureAdapter('fixture')]).get('fixture');
  expect(adapter.capabilities('project').installation.status).toBe('supported');
  expect(adapter.capabilities('global').installation.status).toBe('unsupported');
  expect(adapter.capabilities('project').nativeDelegation.status).toBe('unverified');
  expect(Object.values(adapter.capabilities('project')).every((capability) => capability.reason.length > 0)).toBe(true);
});

test('generates an exact in-memory plan from parsed Core without installing files', () => {
  const core = parseCore([{
    kind: 'rules', path: 'rules/engineering.md',
    content: readFileSync(new URL('../fixtures/core/rules/engineering.md', import.meta.url), 'utf8'),
  }]);
  const adapter = createAdapterRegistry([fixtureAdapter('fixture')]).get('fixture');
  const expected = {
    files: [{
      path: '.fixture/engineering.md',
      content: '# Fixture rule\n\nNever claim that an unexecuted test passed.\n',
      sources: ['rules/engineering.md'],
    }], warnings: [],
  };
  expect(adapter.generate(core, 'project')).toEqual(expected);
  expect(adapter.generate(core, 'project')).toEqual(expected);
  expect(adapter.generate(core, 'global')).toEqual({ files: [], warnings: ['Global scope is unsupported by this fixture.'] });
});
