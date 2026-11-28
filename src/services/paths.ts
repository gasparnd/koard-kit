import { isAbsolute, normalize, resolve } from 'node:path';

export function validateRoot(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !isAbsolute(value) || normalize(value) !== value || /[\x00-\x1f\x7f]/.test(value)) {
    throw new Error('Expected an explicit normalized absolute root.');
  }
}

export function validateRelativePath(value: unknown): asserts value is string {
  if (typeof value !== 'string' || /[\\:\x00-\x1f\x7f]/.test(value) || value.split('/').some((part) =>
    !part || part === '.' || part === '..' || /[. ]$/.test(part) || part.toLowerCase() === '.koard-kit' ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) {
    throw new Error('Expected a safe relative managed path.');
  }
}

export function managedDestination(root: string, path: string): string {
  validateRoot(root);
  validateRelativePath(path);
  return resolve(root, path);
}

// Conservatively treat case and Unicode normalization aliases as collisions.
export const destinationKey = (path: string): string => path.normalize('NFC').toLowerCase();
