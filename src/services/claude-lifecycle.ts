import { prepareInstallation, type InstallationInput } from './installation.js';
import { prepareUpdate, type UpdateInput } from './update.js';
import { prepareUninstallation, type UninstallationInput } from './uninstallation.js';

export const prepareClaudeInstallation = (input: InstallationInput) => prepareInstallation(input, 'claude');
export const prepareClaudeUpdate = (input: UpdateInput) => prepareUpdate(input, 'claude');
export const prepareClaudeUninstallation = (input: UninstallationInput) => prepareUninstallation(input, 'claude');
