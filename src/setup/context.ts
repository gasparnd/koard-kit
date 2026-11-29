export const providers = [
  { value: 'codex', label: 'Codex' },
  { value: 'claude', label: 'Claude Code' },
  { value: 'copilot', label: 'GitHub Copilot (VS Code)' },
  { value: 'opencode', label: 'OpenCode' },
] as const;

export type Provider = (typeof providers)[number]['value'];
export type InstallationScope = 'global' | 'project';

export interface SetupContext {
  providers: Provider[];
  scope: InstallationScope | null;
}

export interface SetupStep {
  id: string;
  execute(context: SetupContext): Promise<SetupContext | null>;
}

export interface SetupPrompts {
  selectProviders(): Promise<Provider[] | null>;
  selectScope(): Promise<InstallationScope | null>;
  confirmInstallation?(): Promise<boolean | null>;
  confirmUninstallation?(): Promise<boolean | null>;
  confirmUpdate?(): Promise<boolean | null>;
}

export type SetupResult =
  | { status: 'cancelled' }
  | { status: 'completed'; context: SetupContext };
