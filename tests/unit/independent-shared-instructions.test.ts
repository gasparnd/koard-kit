import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { planSharedInstructions as plan } from '../../src/services/shared-instructions.js';
import type { SharedInstructionInput } from '../../src/services/shared-instructions.js';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const block = (s: string) => `<!-- koard-kit:begin -->\n${s}\n<!-- koard-kit:end -->\n`;
const path = 'nested/AGENTS.md';
function check(input: SharedInstructionInput) {
  const before = hash(JSON.stringify(input));
  if (input.consent) Object.freeze(input.consent);
  const result = plan(Object.freeze(input));
  expect(hash(JSON.stringify(input))).toBe(before);
  return result;
}
// S1, S2, S4: snapshot consent, preservation, ownership and lifecycle.
test('round trips Unicode, empty and unterminated exterior text', () => {
  for (const current of [null, '', '\uFEFF# Rules\r\n日本語 😀', 'no newline', '\r\n']) {
    const consent = { path, fileChecksum: current === null ? null : hash(current) };
    const created = check({ path, current, desiredBody: 'One\nTwo', ownedBlockChecksum: null, consent });
    expect(created).toEqual({ status: 'write', content: block('One\nTwo') + (current ?? ''), blockChecksum: hash(block('One\nTwo')), expectedFileChecksum: consent.fileChecksum });
    if (created.status !== 'write') throw Error('Expected write');
    const owned = { path, current: created.content, ownedBlockChecksum: created.blockChecksum };
    expect(check({ ...owned, desiredBody: 'One\nTwo\n' })).toEqual({ status: 'unchanged', content: created.content, blockChecksum: created.blockChecksum });
    expect(check({ ...owned, desiredBody: null, consent: { path, fileChecksum: hash(created.content) } })).toEqual({ status: 'write', content: current ?? '', blockChecksum: null, expectedFileChecksum: hash(created.content) });
    expect(check({ ...owned, desiredBody: 'Next', consent })).toEqual({ status: 'conflict', reason: 'consent-required' });
  }
});
// S4: absence and an empty existing file are distinct snapshots.
test('does not interchange absent and empty snapshots or paths', () => {
  for (const [current, fileChecksum] of [[null, hash('')], ['', null]] as const) {
    expect(check({ path, current, desiredBody: 'New', ownedBlockChecksum: null, consent: { path, fileChecksum } })).toEqual({ status: 'conflict', reason: 'consent-required' });
  }
  expect(check({ path, current: 'user', desiredBody: 'New', ownedBlockChecksum: null, consent: { path: './' + path, fileChecksum: hash('user') } })).toEqual({ status: 'conflict', reason: 'consent-required' });
});
// S4: CRLF/EOF owned blocks and external changes interact safely.
test('normalizes only owned bytes and binds consent to changed exterior', () => {
  for (const original of [block('Old').replaceAll('\n', '\r\n'), block('Old').trimEnd()]) {
    const prefix = 'External 😀\r\n';
    const current = prefix + original;
    const input = { path, current, desiredBody: 'New', ownedBlockChecksum: hash(original) };
    expect(check({ ...input, consent: { path, fileChecksum: hash(current) } })).toEqual({ status: 'write', content: prefix + block('New'), blockChecksum: hash(block('New')), expectedFileChecksum: hash(current) });
    expect(check({ ...input, consent: { path, fileChecksum: hash(original) } })).toEqual({ status: 'conflict', reason: 'consent-required' });
  }
});
// S4: malformed namespaces cannot be adopted even with matching ownership.
test('rejects malformed delimiter variants without leaking candidate content', () => {
  for (const current of [block('Old') + '<!-- koard-kit:unknown -->', block('Old').replace('end -->', 'end --> trailing'), block('Old').replace('begin -->', 'begin --> trailing'), '<!-- koard-kit:end -->\n<!-- koard-kit:begin -->\n', block('Old') + block('Other')]) {
    expect(check({ path, current, desiredBody: null, ownedBlockChecksum: hash(current), consent: { path, fileChecksum: hash(current) } })).toEqual({ status: 'conflict', reason: 'invalid-delimiters' });
  }
});
