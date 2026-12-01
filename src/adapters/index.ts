import { createAdapterRegistry } from './registry.js';
import { opencodeAdapter } from './opencode.js';
import { codexAdapter } from './codex.js';
import { claudeAdapter } from './claude.js';

export const createDefaultAdapterRegistry = () => createAdapterRegistry([opencodeAdapter, codexAdapter, claudeAdapter]);
