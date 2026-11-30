import { prepareInstallation, type InstallationInput } from './installation.js';

export type OpenCodeInstallationInput = InstallationInput;
export const prepareOpenCodeInstallation = (input: OpenCodeInstallationInput) => prepareInstallation(input, 'opencode');
