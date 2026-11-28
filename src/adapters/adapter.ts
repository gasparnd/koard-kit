import type { CoreDefinition } from '../core/types.js';
import type { InstallationScope } from '../setup/context.js';

export type CapabilityStatus = 'supported' | 'unsupported' | 'unverified';

export interface Capability {
  readonly status: CapabilityStatus;
  readonly reason: string;
  readonly minimumVersion?: string;
  readonly documentation?: string;
}

export type ProviderCapabilities = Readonly<Record<
  'installation' | 'customAgents' | 'skills' | 'subagents' |
  'nativeDelegation' | 'rules' | 'hooks' | 'toolPermissions', Capability
>>;

export interface GeneratedFile {
  readonly path: string;
  readonly content: string;
  readonly sources: readonly string[];
}

export interface GenerationResult {
  readonly files: readonly GeneratedFile[];
  readonly warnings: readonly string[];
}

export interface ProviderAdapter {
  readonly id: string;
  readonly name: string;
  capabilities(scope: InstallationScope): ProviderCapabilities;
  generate(core: CoreDefinition, scope: InstallationScope): GenerationResult;
}
