import { loadBundledCore } from '../core/catalog.js';
import { prepareOpenCodeInstallation } from '../services/opencode-installation.js';
import { prepareCodexInstallation } from '../services/codex-lifecycle.js';
import { prepareClaudeInstallation } from '../services/claude-lifecycle.js';
import { type InstallationTool } from '../services/installation-tool.js';
import type { CliOptions } from '../program.js';

export async function installProject(options: CliOptions, tool: InstallationTool = 'opencode'): Promise<number> {
  if (!options.cwd || !options.prompts.confirmInstallation) {
    throw new Error('Project root and installation confirmation are required. No files were changed.');
  }
  const core = await loadBundledCore();
  const prepared = await (tool === 'claude' ? prepareClaudeInstallation : tool === 'codex' ? prepareCodexInstallation : prepareOpenCodeInstallation)({
    root: options.cwd, scope: 'project', version: options.version, core,
  });
  options.stdout(`Project: ${options.cwd}\nVersion: ${options.version}\n`);
  options.stdout(`Components: ${core.agents.length} agents, ${core.skills.length} skills, ${core.rules.length} embedded rules, ${core.harnesses.length} harness\n`);
  options.stderr(tool === 'opencode'
    ? 'Native OpenCode compatibility is not verified. Global setup and tools other than OpenCode, Codex or Claude Code are unavailable.\n'
    : tool === 'codex' ? 'Codex role execution and delegation are not verified. Global and mixed-tool setup are unavailable.\n'
      : 'Complete Claude Code native compatibility is not certified. Global and mixed-tool setup are unavailable.\n');
  for (const warning of prepared.warnings) options.stderr(`Warning: ${warning}\n`);
  for (const conflict of prepared.plan.conflicts) options.stderr(`Conflict: ${conflict.path}: ${conflict.reason}\n`);
  if (prepared.plan.conflicts.length) return 1;
  options.stdout('Installation plan:\n');
  for (const operation of prepared.plan.operations) options.stdout(`  ${operation.action}: ${operation.path}\n`);
  options.stdout('Manifest: .koard-kit/manifest.json\nRecovery journal during apply: .koard-kit/pending.json\n');
  if (await options.prompts.confirmInstallation() !== true) {
    options.stderr('Setup cancelled. No files were changed.\n');
    return 130;
  }
  const result = await prepared.apply();
  if (result.status === 'cancelled') {
    options.stderr('Installation cancelled.\n');
    return 130;
  }
  options.stdout(result.status === 'unchanged' ? 'Installation unchanged.\n' : 'Installation complete.\n');
  return 0;
}
