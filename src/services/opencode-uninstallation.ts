import { prepareUninstallation, type UninstallationInput } from './uninstallation.js';

export const prepareOpenCodeUninstallation = (input: UninstallationInput) => prepareUninstallation(input, 'opencode');
