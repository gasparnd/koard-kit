import { resolve } from 'node:path';
import { stringify } from 'yaml';
import type { ProviderAdapter, Capability } from './adapter.js';
import type { CoreComponent, CoreDefinition } from '../core/types.js';
import type { InstallationScope } from '../setup/context.js';
import { validateRoot } from '../services/paths.js';

const roles = new Set(['orchestrator', 'architect', 'developer', 'qa', 'reviewer']);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
function id(name: string): string {
  if (name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) throw new Error('Invalid OpenCode component name.');
  return `koard-${name}`;
}
function validateScope(scope: InstallationScope): void {
  if (scope !== 'project' && scope !== 'global') throw new Error('Unknown installation scope.');
}
function validateCore(core: CoreDefinition): void {
  if (core.harnesses.length) throw new Error('Harness rendering is not implemented.');
  for (const kind of ['rules', 'agents', 'skills'] as const) {
    const names = new Set<string>();
    for (const entry of core[kind]) {
      id(entry.name);
      if (names.has(entry.name)) throw new Error('Duplicate OpenCode component name.');
      names.add(entry.name);
      if (kind === 'agents' && !roles.has(entry.name)) throw new Error(`Unsupported OpenCode role "${entry.name}".`);
      if (kind === 'rules' && Object.values(entry.references).some((names) => names.length)) {
        throw new Error('OpenCode rule bodies must be standalone.');
      }
      if (entry.references.harnesses.length) throw new Error('Harness rendering is not implemented.');
      if (kind === 'skills' && entry.references.rules.length) throw new Error('Rule references are only supported on agents.');
      for (const target of ['agents', 'skills', 'rules'] as const) {
        for (const name of entry.references[target]) {
          if (!core[target].some((candidate) => candidate.name === name)) throw new Error(`Missing ${target} reference "${name}".`);
        }
      }
      if (kind === 'skills' && Object.keys(entry.metadata ?? {}).some((key) => key.startsWith('opencode/'))) {
        throw new Error('Native OpenCode skill controls are not accepted in Core metadata.');
      }
    }
  }
}
function references(entry: CoreComponent): string {
  const lines: string[] = [];
  if (entry.references.agents.length) lines.push(`- Agents: ${[...entry.references.agents].sort(compare).map((name) => `\`${id(name)}\``).join(', ')}.`);
  if (entry.references.skills.length) lines.push(`- Skills: ${[...entry.references.skills].sort(compare).map((name) => `\`${id(name)}\``).join(', ')}. Load a skill with the native skill tool only when needed.`);
  return lines.length ? `\n## Core references\n\n${lines.join('\n')}\n` : '';
}
function markdown(header: Record<string, unknown>, body: string): string {
  return `---\n${stringify(header, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN' })}---\n${body}${body.endsWith('\n') ? '' : '\n'}`;
}
const capability = (status: Capability['status'], reason: string, page: string): Capability =>
  ({ status, reason, documentation: `https://opencode.ai/docs/${page}` });

export const opencodeAdapter: ProviderAdapter = {
  id: 'opencode', name: 'OpenCode',
  capabilities: (scope) => {
    validateScope(scope);
    return {
      installation: capability('unsupported', 'Generation only; installation is not implemented.', 'config'),
      customAgents: capability('unverified', 'V2 Markdown generated; native discovery is not tested.', 'agents'),
      skills: capability('unverified', 'V2 skill files generated for lazy discovery; runtime not tested.', 'skills'),
      subagents: capability('unverified', 'Explicit primary/subagent modes generated; runtime not tested.', 'agents'),
      nativeDelegation: capability('unverified', 'Only the kit orchestrator receives delegation allows; runtime not tested.', 'agents'),
      rules: capability('unverified', 'Direct standalone rules embedded in agent prompts; runtime compliance is not tested.', 'agents'),
      hooks: capability('unsupported', 'No plugins or hooks are generated.', 'build/plugins'),
      toolPermissions: capability('unverified', 'V2 subagent rules generated; enforcement and user overrides are not tested.', 'permissions'),
    };
  },
  generate(core, scope) {
    validateScope(scope);
    validateCore(core);
    const files = core.agents.map((entry) => {
      const orchestrator = entry.name === 'orchestrator';
      const permissions = [{ action: 'subagent', resource: '*', effect: 'deny' }];
      if (orchestrator) {
        for (const target of [...new Set(entry.references.agents)].filter((name) => name !== 'orchestrator').sort(compare)) {
          permissions.push({ action: 'subagent', resource: id(target), effect: 'allow' });
        }
      }
      const policy = orchestrator
        ? 'Work inline by default. Delegate only when the approved task and applicable rules justify it. Do not run every specialist by default.'
        : 'Do not delegate. Complete the assigned scope and report back to the orchestrator.';
      const rules = [...new Set(entry.references.rules)].sort(compare)
        .map((name) => core.rules.find((rule) => rule.name === name)!);
      const ruleBody = rules.map((rule) => `\n<!-- koard-kit:rule:${rule.name}:start -->\n${rule.body}${rule.body.endsWith('\n') ? '' : '\n'}<!-- koard-kit:rule:${rule.name}:end -->\n`).join('');
      const body = `${entry.body}${entry.body.endsWith('\n') ? '' : '\n'}\n## Delegation\n\n${policy}\n${references(entry)}${ruleBody}`;
      return { path: `agents/${id(entry.name)}.md`, sources: [entry.source, ...rules.map((rule) => rule.source)],
        content: markdown({ description: entry.description, mode: orchestrator ? 'primary' : 'subagent', permissions }, body) };
    });
    for (const entry of core.skills) {
      const header: Record<string, unknown> = { name: id(entry.name), description: entry.description };
      if (entry.license !== undefined) header.license = entry.license;
      if (entry.compatibility !== undefined) header.compatibility = entry.compatibility;
      if (entry.metadata !== undefined) header.metadata = Object.fromEntries(Object.entries(entry.metadata).sort(([a], [b]) => compare(a, b)));
      files.push({ path: `skills/${id(entry.name)}/SKILL.md`, sources: [entry.source],
        content: markdown(header, entry.body + references(entry)) });
    }
    return { files: files.sort((a, b) => compare(a.path, b.path)), warnings: [
      'OpenCode V2 discovery and permission enforcement have not been runtime-verified.',
      'Generation only: resolve the OpenCode root explicitly and validate the installation plan before writing.',
    ] };
  },
};

export function openCodeRoot(scope: InstallationScope, roots: { project?: string; globalConfig?: string }): string {
  validateScope(scope);
  const root = scope === 'project' ? roots.project : roots.globalConfig;
  validateRoot(root);
  return scope === 'project' ? resolve(root, '.opencode') : root;
}
