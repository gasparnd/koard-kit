import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { planSharedInstructions } from '../../src/services/shared-instructions.js';
import type { SharedInstructionInput } from '../../src/services/shared-instructions.js';

const hash = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
const block = (text: string) => `<!-- koard-kit:begin -->\n${text}\n<!-- koard-kit:end -->\n`;
const original = block('Original instructions.');
const changed = block('Updated instructions.');
const path = 'AGENTS.md';
function input(current: string | null, desiredBody: string | null, ownedBlockChecksum: string | null = null): SharedInstructionInput {
  return { path, current, desiredBody, ownedBlockChecksum, consent: { path, fileChecksum: current === null ? null : hash(current) } };
}

test.each([null, '', 'No final newline', '# User rules\r\n\r\nKeep these.\r\n'])('creates only the consented block preserving original bytes: %j', (current) => {
  expect(planSharedInstructions(input(current, 'Original instructions.'))).toEqual({
    status: 'write', content: original + (current ?? ''), blockChecksum: hash(original),
    expectedFileChecksum: current === null ? null : hash(current),
  });
});

test('updates and removes only an owned block, preserving user text on both sides', () => {
  const before = '# Before\r\n';
  const after = '\r\nUser text without final newline';
  const current = before + original + after;
  expect(planSharedInstructions(input(current, 'Updated instructions.', hash(original)))).toEqual({
    status: 'write', content: before + changed + after, blockChecksum: hash(changed), expectedFileChecksum: hash(current),
  });
  expect(planSharedInstructions(input(current, null, hash(original)))).toEqual({
    status: 'write', content: before + after, blockChecksum: null, expectedFileChecksum: hash(current),
  });
});

test('is idempotent without requiring consent for a no-op', () => {
  expect(planSharedInstructions({ path, current: original, desiredBody: 'Original instructions.', ownedBlockChecksum: hash(original) }))
    .toEqual({ status: 'unchanged', content: original, blockChecksum: hash(original) });
  expect(planSharedInstructions({ path, current: null, desiredBody: null, ownedBlockChecksum: null }))
    .toEqual({ status: 'unchanged', content: null, blockChecksum: null });
});

test.each(['Original instructions.', null])('does not adopt a preexisting unowned block: %j', (desired) => {
  expect(planSharedInstructions(input(original, desired))).toEqual({ status: 'conflict', reason: 'unowned-block' });
});

test.each(['Updated instructions.', null])('preserves manual block changes: %j', (desired) => {
  expect(planSharedInstructions(input(changed, desired, hash(original))))
    .toEqual({ status: 'conflict', reason: 'modified-block' });
  expect(planSharedInstructions(input('User deleted the block', desired, hash(original))))
    .toEqual({ status: 'conflict', reason: 'missing-owned-block' });
});

test.each([
  original + original,
  '<!-- koard-kit:begin -->\nUnclosed',
  '<!-- koard-kit:end -->\n',
  `Inline ${original}`,
  '<!-- koard-kit:begin -->\n<!-- koard-kit:begin -->\n<!-- koard-kit:end -->\n',
])('rejects ambiguous or malformed delimiters: %j', (current) => {
  expect(planSharedInstructions(input(current, 'New'))).toEqual({ status: 'conflict', reason: 'invalid-delimiters' });
});

test.each(['', ' \n', '<!-- koard-kit:begin -->', '<!-- koard-kit:end -->'])('rejects empty or marker-bearing payloads: %j', (body) => {
  expect(planSharedInstructions(input(null, body))).toEqual({ status: 'conflict', reason: 'invalid-body' });
});

test.each([undefined, { path: 'OTHER.md', fileChecksum: null }, { path, fileChecksum: 'stale' }])('requires consent bound to the exact file snapshot', (consent) => {
  const request = input(null, 'New');
  const { consent: _unused, ...rest } = request;
  expect(planSharedInstructions(consent === undefined ? rest : { ...rest, consent }))
    .toEqual({ status: 'conflict', reason: 'consent-required' });
});

test('requires fresh consent for replacement and removal', () => {
  for (const desiredBody of ['New', null]) {
    expect(planSharedInstructions({ path, current: original, desiredBody, ownedBlockChecksum: hash(original) }))
      .toEqual({ status: 'conflict', reason: 'consent-required' });
  }
});

test('recognizes an owned CRLF block and preserves the surrounding text', () => {
  const windows = original.replaceAll('\n', '\r\n');
  expect(planSharedInstructions(input(`Before\r\n${windows}After`, null, hash(windows))))
    .toEqual({ status: 'write', content: 'Before\r\nAfter', blockChecksum: null, expectedFileChecksum: hash(`Before\r\n${windows}After`) });
});
