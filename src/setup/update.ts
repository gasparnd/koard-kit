import type { CliOptions } from '../program.js';
import { loadBundledCore } from '../core/catalog.js';
import { prepareOpenCodeUpdate } from '../services/opencode-update.js';

export async function updateProject(options: CliOptions): Promise<number> {
  if (!options.cwd || !options.prompts.confirmUpdate) throw new Error('Project root and update confirmation are required. No files were changed.');
  const prepared = await prepareOpenCodeUpdate({ root: options.cwd, scope: 'project', tools: ['opencode'],
    version: options.version, core: await loadBundledCore() });
  options.stdout(`Tools: OpenCode\nScope: project\nProject: ${options.cwd}\nCore version: ${prepared.previousVersion} -> ${options.version}\nUpdate plan:\n`);
  options.stderr('Native OpenCode compatibility is not verified. No downloads or executable updates will be performed.\n');
  for (const warning of prepared.warnings) options.stderr(`Warning: ${warning}\n`);
  for (const conflict of prepared.plan.conflicts) options.stderr(`Conflict: ${conflict.path}: ${conflict.reason}\n`);
  if (prepared.plan.conflicts.length) return 1;
  for (const operation of prepared.plan.operations) options.stdout(`  ${operation.action}: ${operation.path}\n`);
  options.stdout('Manifest: .koard-kit/manifest.json\nRecovery journal during apply: .koard-kit/pending.json\n');
  if (await options.prompts.confirmUpdate() !== true) {
    options.stderr('Update cancelled. No files were changed.\n');
    return 130;
  }
  const result = await prepared.apply();
  if (result.status === 'cancelled') { options.stderr('Update cancelled.\n'); return 130; }
  options.stdout(result.status === 'unchanged' ? 'Installation unchanged.\n' : 'Update complete.\n');
  return 0;
}
