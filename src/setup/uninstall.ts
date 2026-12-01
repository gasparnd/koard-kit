import type { CliOptions } from '../program.js';
import { prepareOpenCodeUninstallation } from '../services/opencode-uninstallation.js';
import { prepareCodexUninstallation } from '../services/codex-lifecycle.js';
import { prepareClaudeUninstallation } from '../services/claude-lifecycle.js';
import { toolLabel, type InstallationTool } from '../services/installation-tool.js';

export async function uninstallProject(options: CliOptions, tool: InstallationTool = 'opencode'): Promise<number> {
  if (!options.cwd || !options.prompts.confirmUninstallation) {
    throw new Error('Project root and uninstallation confirmation are required. No files were changed.');
  }
  const prepared = await (tool === 'claude' ? prepareClaudeUninstallation : tool === 'codex' ? prepareCodexUninstallation : prepareOpenCodeUninstallation)({ root: options.cwd, scope: 'project', tools: [tool] });
  options.stdout(`Tools: ${toolLabel(tool)}\nScope: project\nProject: ${options.cwd}\nUninstallation plan:\n`);
  for (const conflict of prepared.plan.conflicts) options.stderr(`Conflict: ${conflict.path}: ${conflict.reason}\n`);
  if (prepared.plan.conflicts.length) return 1;
  for (const operation of prepared.plan.operations) options.stdout(`  ${operation.action}: ${operation.path}\n`);
  options.stdout('  remove: .koard-kit/manifest.json\nDirectories and unrelated files will be retained.\n');
  if (await options.prompts.confirmUninstallation() !== true) {
    options.stderr('Uninstall cancelled. No files were changed.\n');
    return 130;
  }
  const result = await prepared.apply();
  if (result.status === 'cancelled') {
    options.stderr('Uninstallation cancelled.\n');
    return 130;
  }
  options.stdout('Uninstallation complete.\n');
  return 0;
}
