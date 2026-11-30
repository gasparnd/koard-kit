import { stringify } from 'yaml';
import type { CoreComponent, CoreDefinition } from '../core/types.js';
import type { Capability, GeneratedFile, ProviderAdapter } from './adapter.js';

const roles = new Set(['orchestrator', 'architect', 'developer', 'qa', 'reviewer']);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const id = (name: string) => `koard-${name}`;
const harnessId = (name: string) => `koard-harness-${name}`;
const warning = 'Specialist delegation restrictions are instructions only, not native enforcement.';

function validate(core: CoreDefinition): void {
  const destinations = new Set<string>();
  for (const kind of ['agents', 'skills', 'rules', 'harnesses'] as const) {
    const names = new Set<string>();
    for (const entry of core[kind]) {
      if (entry.name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) {
        throw new Error('Invalid Codex component name.');
      }
      if (names.has(entry.name)) throw new Error('Duplicate Codex component name.');
      names.add(entry.name);
      if (kind === 'agents' && !roles.has(entry.name)) throw new Error('Unsupported Codex role.');
      for (const targetKind of ['agents', 'skills', 'rules', 'harnesses'] as const) {
        for (const name of entry.references[targetKind]) {
          if (!core[targetKind].some(target => target.name === name)) throw new Error('Unknown Codex Core reference.');
        }
      }
      if (kind === 'skills' || kind === 'harnesses' || (kind === 'agents' && entry.name === 'orchestrator')) {
        const destination = kind === 'harnesses' ? harnessId(entry.name) : id(entry.name);
        if (destinations.has(destination)) throw new Error('Duplicate Codex skill destination.');
        destinations.add(destination);
      }
    }
  }
}

function references(entry: CoreComponent): string {
  const lines: string[] = [];
  const agents = entry.references.agents.filter(name => name !== 'orchestrator').sort(compare);
  if (agents.length) lines.push(`- Specialist roles: ${agents.map(name => `\`${id(name)}\``).join(', ')}.`);
  if (entry.references.skills.length) lines.push(`- Skills: ${[...entry.references.skills].sort(compare).map(name => `$${id(name)}`).join(', ')}. Load only when needed.`);
  if (entry.references.harnesses.length) lines.push(`- Harnesses: ${[...entry.references.harnesses].sort(compare).map(name => `$${harnessId(name)}`).join(', ')}. Load only the matching workflow, not every harness.`);
  return lines.length ? `\n## Core references\n\n${lines.join('\n')}\n` : '';
}

function skill(name: string, entry: CoreComponent, body: string): string {
  const header = { name, description: entry.description,
    ...(entry.license === undefined ? {} : { license: entry.license }),
    ...(entry.compatibility === undefined ? {} : { compatibility: entry.compatibility }),
    ...(entry.metadata === undefined ? {} : { metadata: Object.fromEntries(Object.entries(entry.metadata).sort(([a], [b]) => compare(a, b))) }) };
  return `---\n${stringify(header, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE' })}---\n${body}${body.endsWith('\n') ? '' : '\n'}`;
}

const capability = (status: Capability['status'], reason: string): Capability => ({
  status, reason, documentation: 'https://developers.openai.com/codex/agent-configuration/subagents',
});

/** Pure project-relative rendering; lifecycle writes belong to installation services. */
export const codexAdapter: ProviderAdapter = {
  id: 'codex', name: 'Codex',
  capabilities(scope) {
    if (scope !== 'project' && scope !== 'global') throw new Error('Unknown installation scope.');
    const native = (reason: string) => capability(scope === 'project' ? 'unverified' : 'unsupported',
      scope === 'project' ? reason : 'Global Codex generation is not implemented.');
    return {
      installation: capability(scope === 'project' ? 'supported' : 'unsupported',
        scope === 'project' ? 'Project setup, update and uninstall are available; native execution remains unverified.' : 'Global Codex installation is not implemented.'),
      customAgents: native('Four specialist TOML roles; orchestrator is an explicit skill, not a selectable primary agent.'),
      skills: native('Project skills and lazy harnesses generated; native loading has not been tested.'),
      subagents: native('Codex 0.149.0 role format; native spawning has not been tested.'),
      nativeDelegation: native('Orchestrator requests native delegation; runtime behavior has not been tested.'),
      rules: native('Direct rule bodies embedded in role instructions; compliance is not enforced.'),
      hooks: capability('unsupported', 'No hooks are generated.'),
      toolPermissions: capability('unsupported', warning),
    };
  },
  generate(core, scope) {
    if (scope !== 'project') throw new Error('Codex generation supports project scope only.');
    validate(core);
    const files: GeneratedFile[] = [];
    for (const entry of core.agents) {
      const orchestrator = entry.name === 'orchestrator';
      const rules = [...new Set(entry.references.rules)].sort(compare).map(name => core.rules.find(rule => rule.name === name)!);
      const policy = orchestrator
        ? 'Activate this workflow in the primary session only after explicit invocation of $koard-orchestrator. Work inline by default. Delegate only to the referenced specialist roles when justified; never spawn another orchestrator.'
        : 'Do not delegate or spawn agents. Return your result or blocker to the parent orchestrator.';
      const body = `${entry.body}\n\n## Codex execution contract\n\n${policy}\n${warning}\n${references(entry)}${rules.map(rule => `\n<!-- koard-kit:rule:${rule.name}:start -->\n${rule.body}\n<!-- koard-kit:rule:${rule.name}:end -->\n`).join('')}`;
      const sources = [entry.source, ...rules.map(rule => rule.source)];
      if (orchestrator) {
        files.push({ path: '.agents/skills/koard-orchestrator/SKILL.md', content: skill(id(entry.name), entry, body), sources });
        files.push({ path: '.agents/skills/koard-orchestrator/agents/openai.yaml',
          content: 'policy:\n  allow_implicit_invocation: false\n', sources: [entry.source] });
      } else {
        // JSON quoted strings are valid TOML basic strings for Core text.
        const fields = { name: id(entry.name), description: entry.description, developer_instructions: body };
        files.push({ path: `.codex/agents/${id(entry.name)}.toml`, sources,
          content: Object.entries(fields).map(([key, value]) => `${key} = ${JSON.stringify(value)}\n`).join('') });
      }
    }
    for (const kind of ['skills', 'harnesses'] as const) {
      for (const entry of core[kind]) {
        const name = kind === 'harnesses' ? harnessId(entry.name) : id(entry.name);
        const policy = kind === 'harnesses' ? '\n## Harness contract\n\nUse only for the authorized task. Referenced roles are optional, not a required pipeline. This skill grants no delegation permissions.\n' : '';
        files.push({ path: `.agents/skills/${name}/SKILL.md`, sources: [entry.source],
          content: skill(name, entry, entry.body + policy + references(entry)) });
      }
    }
    return { files: files.sort((a, b) => compare(a.path, b.path)), warnings: [warning,
      'Codex 0.149.0 is a source reference, not a certified minimum version; native loading is unverified.',
      'Generation only: paths are relative to the project root; no shared configuration is modified.'] };
  },
};
