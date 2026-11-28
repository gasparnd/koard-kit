import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { planSharedInstructions as plan } from '../../src/services/shared-instructions.js';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const original = '<!-- koard-kit:begin -->\nOld\n<!-- koard-kit:end -->\n';
// S1/S2/S4: reject adoption, tampering and deletion on both update/removal.
test('ownership checks precede valid snapshot consent', () => {
  for (const desiredBody of ['New', null]) {
    for (const [current, ownedBlockChecksum, reason] of [
      [original, null, 'unowned-block'],
      [original.replace('Old', 'Edited'), hash(original), 'modified-block'],
      ['User removed block', hash(original), 'missing-owned-block'],
    ] as const) {
      const input = Object.freeze({ path: 'AGENTS.md', current, desiredBody, ownedBlockChecksum, consent: Object.freeze({ path: 'AGENTS.md', fileChecksum: hash(current) }) });
      const before = hash(JSON.stringify(input));
      expect(plan(input)).toEqual({ status: 'conflict', reason });
      expect(hash(JSON.stringify(input))).toBe(before);
    }
    expect(plan({ path: 'AGENTS.md', current: original, desiredBody, ownedBlockChecksum: hash(original) })).toEqual({ status: 'conflict', reason: 'consent-required' });
  }
});
// S4: invalid bodies are never silently accepted.
test('rejects blank and reserved payloads with exact errors', () => {
  for (const desiredBody of ['', '\t\r\n', '\u00a0', 'Text <!-- koard-kit:unknown -->']) {
    expect(plan({ path: 'AGENTS.md', current: null, desiredBody, ownedBlockChecksum: null, consent: { path: 'AGENTS.md', fileChecksum: null } })).toEqual({ status: 'conflict', reason: 'invalid-body' });
  }
});
