import { parseCore } from './parse.js';
import { readFile } from 'node:fs/promises';
import type { CoreSource, ComponentKind } from './types.js';

const catalog: Readonly<Record<ComponentKind, readonly string[]>> = {
  agents: ['architect', 'developer', 'orchestrator', 'qa', 'reviewer'],
  skills: ['delegation', 'odd', 'tdd'],
  rules: ['engineering', 'git', 'security'],
  harnesses: ['feature-development'],
};

export async function loadBundledCore() {
  const sources: CoreSource[] = [];
  for (const kind of ['agents', 'skills', 'rules', 'harnesses'] as const) {
    for (const name of catalog[kind]) {
      const path = `core/${kind}/${name}${kind === 'skills' ? '/SKILL.md' : '.md'}`;
      sources.push({ kind, path, content: await readFile(new URL(`../../${path}`, import.meta.url), 'utf8') });
    }
  }
  return parseCore(sources);
}
