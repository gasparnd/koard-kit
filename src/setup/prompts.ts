import { confirm, isCancel, multiselect, select } from '@clack/prompts';
import { providers } from './context.js';
import type { InstallationScope, Provider, SetupPrompts } from './context.js';

export const terminalPrompts: SetupPrompts = {
  async confirmUpdate() {
    const result = await confirm({ message: 'Apply these bundled catalog changes?', initialValue: false });
    return isCancel(result) ? null : result;
  },
  async confirmUninstallation() {
    const result = await confirm({ message: 'Remove these managed files and the manifest?', initialValue: false });
    return isCancel(result) ? null : result;
  },
  async confirmInstallation() {
    const result = await confirm({ message: 'Apply this installation plan?', initialValue: false });
    return isCancel(result) ? null : result;
  },
  async selectProviders() {
    const result = await multiselect<Provider>({
      message: 'Select tools to configure',
      options: [...providers],
      required: true,
    });
    return isCancel(result) ? null : result;
  },
  async selectScope() {
    const result = await select<InstallationScope>({
      message: 'Select installation scope',
      options: [
        { value: 'global', label: 'Global (current user)' },
        { value: 'project', label: 'Project (current directory)' },
      ],
    });
    return isCancel(result) ? null : result;
  },
};
