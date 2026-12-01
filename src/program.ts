import { Command, CommanderError } from 'commander';
import { providers } from './setup/context.js';
import type { SetupPrompts } from './setup/context.js';
import { createSetupSteps } from './setup/steps.js';
import { runWizard } from './setup/wizard.js';
import { installProject } from './setup/install.js';
import { uninstallProject } from './setup/uninstall.js';
import { updateProject } from './setup/update.js';

export interface CliOptions {
  version: string;
  stdout(text: string): void;
  stderr(text: string): void;
  interactive: boolean;
  prompts: SetupPrompts;
  cwd?: string;
}

export async function runCli(args: string[], options: CliOptions): Promise<number> {
  let exitCode = 0;
  const program = new Command()
    .name('koard-kit')
    .usage('[options] [command]')
    .description('Configure AI engineering tools. OpenCode, Codex or Claude Code project setup, update and uninstall are available; native compatibility is not verified.')
    .helpOption(false)
    .option('-h, --help', 'display help for command')
    .option('-V, --version', 'output the version number')
    .exitOverride()
    .configureOutput({ writeOut: options.stdout, writeErr: options.stderr });

  function showRequestedInfo(command: Command): boolean {
    if (program.opts().version) {
      options.stdout(`${options.version}\n`);
      return true;
    }
    if (program.opts().help || command.opts().help) {
      command.outputHelp();
      return true;
    }
    return false;
  }

  program.argument('[command]').action((command?: string) => {
    if (command) program.error(`error: unknown command '${command}'`, { code: 'commander.unknownCommand' });
    showRequestedInfo(program);
  });

  function addCommand(name: string, description: string, action: () => void | Promise<void>) {
    const command = program.command(name)
      .description(description)
      .helpOption(false)
      .option('-h, --help', 'display help for command');
    command.action(async () => {
      if (!showRequestedInfo(command)) await action();
    });
  }

  // Ordinary options let Commander validate all arguments before help/version exit.
  addCommand('setup', 'Preview and confirm initial OpenCode, Codex or Claude Code project installation (interactive)', async () => {
    if (!options.interactive) throw new Error('Setup requires an interactive terminal.');
    const result = await runWizard(createSetupSteps(options.prompts));
    if (result.status === 'cancelled') {
      options.stderr('Setup cancelled. No files were changed.\n');
      exitCode = 130;
      return;
    }
    const labels = result.context.providers.map((id) => providers.find((provider) => provider.value === id)?.label ?? id);
    options.stdout(`Tools: ${labels.join(', ')}\nScope: ${result.context.scope}\n`);
    const tool = result.context.providers[0];
    if (result.context.scope !== 'project' || result.context.providers.length !== 1 || (tool !== 'opencode' && tool !== 'codex' && tool !== 'claude')) {
      throw new Error('Only single-tool OpenCode, Codex or Claude Code project installation is available. No files were changed.');
    }
    exitCode = await installProject(options, tool);
  });

  addCommand('uninstall', 'Preview and confirm removal of unchanged OpenCode, Codex or Claude Code project files (interactive)', async () => {
    if (!options.interactive) throw new Error('Uninstall requires an interactive terminal.');
    const result = await runWizard(createSetupSteps(options.prompts));
    if (result.status === 'cancelled') {
      options.stderr('Uninstall cancelled. No files were changed.\n');
      exitCode = 130;
      return;
    }
    const tool = result.context.providers[0];
    if (result.context.scope !== 'project' || result.context.providers.length !== 1 || (tool !== 'opencode' && tool !== 'codex' && tool !== 'claude')) {
      throw new Error('Only single-tool OpenCode, Codex or Claude Code project uninstallation is available. No files were changed.');
    }
    exitCode = await uninstallProject(options, tool);
  });

  addCommand('update', 'Preview and confirm OpenCode, Codex or Claude Code project changes from the bundled catalog (interactive)', async () => {
    if (!options.interactive) throw new Error('Update requires an interactive terminal.');
    const result = await runWizard(createSetupSteps(options.prompts));
    if (result.status === 'cancelled') {
      options.stderr('Update cancelled. No files were changed.\n');
      exitCode = 130;
      return;
    }
    const tool = result.context.providers[0];
    if (result.context.scope !== 'project' || result.context.providers.length !== 1 || (tool !== 'opencode' && tool !== 'codex' && tool !== 'claude')) {
      throw new Error('Only single-tool OpenCode, Codex or Claude Code project update is available. No files were changed.');
    }
    exitCode = await updateProject(options, tool);
  });

  try {
    await program.parseAsync(args.length === 0 ? ['--help'] : args, { from: 'user' });
    return exitCode;
  } catch (error) {
    if (error instanceof CommanderError) return error.exitCode;
    options.stderr(`${error instanceof Error ? error.message : 'Command failed.'}\n`);
    return 1;
  }
}
