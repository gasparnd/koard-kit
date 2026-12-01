import { relative, resolve, sep } from 'node:path';
import { opencodeAdapter, openCodeRoot } from '../adapters/opencode.js';
import { codexAdapter } from '../adapters/codex.js';
import { claudeAdapter } from '../adapters/claude.js';
import type { CoreDefinition } from '../core/types.js';
import type { InstallationScope } from '../setup/context.js';
import type { InstallationManifest } from './manifest.js';
import { assertOpenCodeOwnership } from './opencode-ownership.js';
import { validateRelativePath } from './paths.js';

export type InstallationTool = 'opencode' | 'codex' | 'claude';
export function toolLabel(tool: InstallationTool): string {
  if (tool === 'opencode') return 'OpenCode';
  if (tool === 'codex') return 'Codex';
  if (tool === 'claude') return 'Claude Code';
  throw new Error('Unsupported installation tool.');
}

export function generateInstallationFiles(tool: InstallationTool, input: {
  core: CoreDefinition; scope: InstallationScope; root: string; globalDirectory?: string;
}) {
  toolLabel(tool);
  let prefix = '';
  if (tool === 'opencode') {
    if (input.scope === 'global') validateRelativePath(input.globalDirectory);
    const providerRoot = openCodeRoot(input.scope, input.scope === 'project' ? { project: input.root }
      : { globalConfig: resolve(input.root, input.globalDirectory!) });
    prefix = relative(input.root, providerRoot).split(sep).join('/');
    validateRelativePath(prefix);
  }
  const generated = (tool === 'opencode' ? opencodeAdapter : tool === 'codex' ? codexAdapter : claudeAdapter).generate(input.core, input.scope);
  const desired = generated.files.map(file => ({ ...file, root: 'installation',
    path: prefix ? `${prefix}/${file.path}` : file.path, tools: [tool], ownership: 'file' as const }));
  return { generated, desired };
}

export function assertToolOwnership(manifest: InstallationManifest, tool: InstallationTool): void {
  toolLabel(tool);
  if (tool === 'opencode') return assertOpenCodeOwnership(manifest);
  const allowed = tool === 'claude'
    ? /^(?:\.claude\/agents\/koard-(?:orchestrator|architect|developer|qa|reviewer)\.md|\.claude\/skills\/koard-[a-z0-9]+(?:-[a-z0-9]+)*\/SKILL\.md)$/
    : /^(?:\.codex\/agents\/koard-(?:architect|developer|qa|reviewer)\.toml|\.agents\/skills\/koard-[a-z][a-z0-9-]*\/SKILL\.md|\.agents\/skills\/koard-orchestrator\/agents\/openai\.yaml)$/;
  if (manifest.tools.length !== 1 || manifest.tools[0] !== tool || manifest.files.length === 0 || manifest.files.some(file =>
    file.root !== 'installation' || file.ownership !== 'file' || file.tools.length !== 1 || file.tools[0] !== tool || !allowed.test(file.path))) {
    throw new Error(`Unsupported ${toolLabel(tool)} installation.`);
  }
}
