import { createAdapterRegistry } from './registry.js';
import { opencodeAdapter } from './opencode.js';

export const createDefaultAdapterRegistry = () => createAdapterRegistry([opencodeAdapter]);
