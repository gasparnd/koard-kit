import { stringify } from 'yaml';
import type { CoreComponent, CoreDefinition } from '../core/types.js';
import { componentKinds } from '../core/types.js';
import type { Capability, GeneratedFile, ProviderAdapter } from './adapter.js';

const roles = new Set(['orchestrator', 'architect', 'developer', 'qa', 'reviewer']);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const id = (name: string) => `koard-${name}`;
const harnessId = (name: string) => `koard-harness-${name}`;
const warning = 'Start the orchestrator with claude --agent koard-orchestrator. Its Agent type allowlist is ignored when invoked as a subagent; the main-session-only instruction is not native enforcement.';

function validate(core: CoreDefinition): void {
  const destinations = new Set<string>();
  for (const kind of componentKinds) {
    const names = new Set<string>();
    for (const entry of core[kind]) {
      const nativeName = kind === 'harnesses' ? harnessId(entry.name) : id(entry.name);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name) || nativeName.length > 64) {
        throw new Error('Invalid Claude component name.');
      }
      if (names.has(entry.name)) throw new Error('Duplicate Claude component name.');
      names.add(entry.name);
      if (kind === 'agents' && !roles.has(entry.name)) throw new Error('Unknown Claude role.');
      for (const target of componentKinds) {
        for (const name of entry.references[target]) {
          if (!core[target].some(component => component.name === name)) throw new Error('Unknown Claude reference.');
        }
      }
      if (kind !== 'rules') {
        const destination = `${kind === 'agents' ? 'agents' : 'skills'}/${nativeName}`;
        if (destinations.has(destination)) throw new Error('Duplicate Claude destination.');
        destinations.add(destination);
      }
    }
  }
}

function references(entry: CoreComponent): string {
  const lines: string[] = [];
  const agents = entry.references.agents.filter(name => name !== 'orchestrator').sort(compare);
  if (agents.length) lines.push(`- Specialist roles: ${agents.map(name => `\`${id(name)}\``).join(', ')}. References do not grant delegation permission.`);
  if (entry.references.skills.length) lines.push(`- Skills: ${[...entry.references.skills].sort(compare).map(name => `\`${id(name)}\``).join(', ')}. Use the Skill tool only when needed.`);
  if (entry.references.harnesses.length) lines.push(`- Harnesses: ${[...entry.references.harnesses].sort(compare).map(name => `\`${harnessId(name)}\``).join(', ')}. Load only the matching workflow with the Skill tool.`);
  return lines.length ? `\n## Core references\n\n${lines.join('\n')}\n` : '';
}

function markdown(header: Record<string, unknown>, body: string): string {
  return `---\n${stringify(header, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE' })}---\n${body}${body.endsWith('\n') ? '' : '\n'}`;
}

const capability = (status: Capability['status'], reason: string): Capability => ({
  status, reason, documentation: 'https://code.claude.com/docs/en/sub-agents',
});

/** Pure project rendering; no installation, runtime invocation or configuration writes. */
export const claudeAdapter: ProviderAdapter = {
  id: 'claude', name: 'Claude Code',
  capabilities(scope) {
    if (scope !== 'project' && scope !== 'global') throw new Error('Unknown installation scope.');
    const native = (reason: string) => capability(scope === 'project' ? 'unverified' : 'unsupported',
      scope === 'project' ? reason : 'Global Claude generation is not implemented.');
    return {
      installation: capability(scope === 'project' ? 'supported' : 'unsupported',
        scope === 'project' ? 'Project setup, update and uninstall are available; complete native compatibility is not certified.' : 'Global Claude installation is not implemented.'),
      customAgents: native('Five agents discovered on Claude Code 2.1.325; broader compatibility remains unverified.'),
      skills: native('ODD and feature harness loaded on Claude Code 2.1.325; remaining skills and environments are unverified.'),
      subagents: native('Architect delegation observed on Claude Code 2.1.325; complete role behavior remains unverified.'),
      nativeDelegation: native(warning),
      rules: native('Direct rule bodies embedded in role instructions; compliance is not enforced.'),
      hooks: capability('unsupported', 'No hooks are generated.'),
      toolPermissions: native('Main-thread Agent allowlist rejection observed on Claude Code 2.1.325; specialist denial and broader enforcement remain unverified.'),
    };
  },
  generate(core, scope) {
    if (scope !== 'project') throw new Error('Claude generation supports project scope only.');
    validate(core);
    const files: GeneratedFile[] = [];
    for (const entry of core.agents) {
      const orchestrator = entry.name === 'orchestrator';
      const specialists = [...new Set(entry.references.agents)].filter(name => name !== 'orchestrator').sort(compare);
      const delegation = orchestrator && specialists.length > 0
        ? { tools: [`Agent(${specialists.map(id).join(', ')})`, 'Read', 'Glob', 'Grep', 'Edit', 'Write', 'Bash', 'Skill', 'AskUserQuestion'] }
        : { disallowedTools: ['Agent'] };
      const rules = [...new Set(entry.references.rules)].sort(compare).map(name => core.rules.find(rule => rule.name === name)!);
      const policy = orchestrator
        ? 'Use only as the main session started with claude --agent koard-orchestrator. If invoked as a subagent, stop and report that this entrypoint is unsupported; do not work or delegate. Work inline by default and delegate only to the listed specialists when justified. Never spawn another orchestrator.'
        : 'Do not delegate or spawn agents. Return the result or blocker to the parent orchestrator.';
      const body = `${entry.body}\n\n## Claude execution contract\n\n${policy}\n${references(entry)}${rules.map(rule => `\n<!-- koard-kit:rule:${rule.name}:start -->\n${rule.body}\n<!-- koard-kit:rule:${rule.name}:end -->\n`).join('')}`;
      files.push({ path: `.claude/agents/${id(entry.name)}.md`,
        content: markdown({ name: id(entry.name), description: entry.description, ...delegation }, body),
        sources: [entry.source, ...rules.map(rule => rule.source)] });
    }
    for (const kind of ['skills', 'harnesses'] as const) {
      for (const entry of core[kind]) {
        const name = kind === 'skills' ? id(entry.name) : harnessId(entry.name);
        files.push({ path: `.claude/skills/${name}/SKILL.md`,
          content: markdown({ name, description: entry.description }, entry.body + references(entry)), sources: [entry.source] });
      }
    }
    return { files: files.sort((a, b) => compare(a.path, b.path)), warnings: [warning,
      'Complete Claude native compatibility has not been verified. Limited discovery, skill loading and main-thread delegation checks passed on 2.1.325. Existing instructions and higher-priority configuration can affect behavior.'] };
  },
};
