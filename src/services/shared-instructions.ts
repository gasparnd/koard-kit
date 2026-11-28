import { createHash } from 'node:crypto';

export interface SharedInstructionInput {
  readonly path: string;
  readonly current: string | null;
  readonly desiredBody: string | null;
  readonly ownedBlockChecksum: string | null;
  readonly consent?: { readonly path: string; readonly fileChecksum: string | null };
}

export type SharedInstructionPlan =
  | { readonly status: 'conflict'; readonly reason: string }
  | { readonly status: 'unchanged'; readonly content: string | null; readonly blockChecksum: string | null }
  | { readonly status: 'write'; readonly content: string; readonly blockChecksum: string | null; readonly expectedFileChecksum: string | null };

export function planSharedInstructions(input: SharedInstructionInput): SharedInstructionPlan {
  const conflict = (reason: string): SharedInstructionPlan => ({ status: 'conflict', reason });
  const { current, desiredBody, ownedBlockChecksum, consent } = input;
  const text = current ?? '';
  const namespace = '<!-- koard-kit:';
  if (desiredBody !== null && (!desiredBody.trim() || desiredBody.includes(namespace))) {
    return conflict('invalid-body');
  }

  const markers = text.split(namespace).length - 1;
  const match = /^<!-- koard-kit:begin -->\r?\n[\s\S]*?^<!-- koard-kit:end -->(?:\r?\n|$)/m.exec(text);
  if (markers !== 0 && (markers !== 2 || !match)) return conflict('invalid-delimiters');
  if (match && ownedBlockChecksum === null) return conflict('unowned-block');
  if (!match && ownedBlockChecksum !== null) return conflict('missing-owned-block');
  if (match && checksum(match[0]) !== ownedBlockChecksum) return conflict('modified-block');

  const replacement = desiredBody === null ? '' :
    `<!-- koard-kit:begin -->\n${desiredBody}${desiredBody.endsWith('\n') ? '' : '\n'}<!-- koard-kit:end -->\n`;
  const content = match
    ? text.slice(0, match.index) + replacement + text.slice(match.index + match[0].length)
    : replacement + text;
  const blockChecksum = replacement ? checksum(replacement) : null;
  if (content === text) return { status: 'unchanged', content: current, blockChecksum };

  const expectedFileChecksum = current === null ? null : checksum(current);
  if (!consent || consent.path !== input.path || consent.fileChecksum !== expectedFileChecksum) {
    return conflict('consent-required');
  }
  return { status: 'write', content, blockChecksum, expectedFileChecksum };
}

function checksum(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}
