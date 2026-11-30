import { prepareInstallation, type InstallationInput } from './installation.js';
import { prepareUpdate, type UpdateInput } from './update.js';
import { prepareUninstallation, type UninstallationInput } from './uninstallation.js';

export const prepareCodexInstallation = (input: InstallationInput) => prepareInstallation(input, 'codex');
export const prepareCodexUpdate = (input: UpdateInput) => prepareUpdate(input, 'codex');
export const prepareCodexUninstallation = (input: UninstallationInput) => prepareUninstallation(input, 'codex');
