import { prepareUpdate, type UpdateInput } from './update.js';

export const prepareOpenCodeUpdate = (input: UpdateInput) => prepareUpdate(input, 'opencode');
