import type { ProviderAdapter } from './adapter.js';

export interface AdapterRegistry {
  list(): readonly ProviderAdapter[];
  get(id: string): ProviderAdapter;
}

export function createAdapterRegistry(adapters: readonly ProviderAdapter[]): AdapterRegistry {
  const entries = new Map<string, ProviderAdapter>();
  for (const adapter of adapters) {
    if (typeof adapter.id !== 'string' || !adapter.id || adapter.id.trim() !== adapter.id) {
      throw new Error('Adapter ID must be a nonempty trimmed string.');
    }
    if (entries.has(adapter.id)) throw new Error(`Duplicate adapter "${adapter.id}".`);
    entries.set(adapter.id, adapter);
  }
  const ordered = [...entries.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return {
    list: () => [...ordered],
    get: (id) => {
      const adapter = entries.get(id);
      if (!adapter) throw new Error(`Unknown adapter "${id}".`);
      return adapter;
    },
  };
}
