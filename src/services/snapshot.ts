import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, readdir } from 'node:fs/promises';
import { join, parse, relative, sep } from 'node:path';
import { destinationKey, managedDestination, validateRoot } from './paths.js';

export const contentChecksum = (content: string): string => createHash('sha256').update(content, 'utf8').digest('hex');

export async function readSnapshot(root: string, path: string): Promise<{ content: string | null; checksum: string | null }> {
  return readDestination(root, managedDestination(root, path));
}

export async function readControlSnapshot(root: string, name: string) {
  validateRoot(root);
  const stagedManifest = /^manifest\.json\.koard-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/;
  if (name !== 'manifest.json' && name !== 'pending.json' && !stagedManifest.test(name)) throw new Error('Invalid control file.');
  return readDestination(root, join(root, '.koard-kit', name));
}

async function readDestination(root: string, destination: string): Promise<{ content: string | null; checksum: string | null }> {
  let parent = parse(destination).root;
  const parts = relative(parent, destination).split(sep);
  for (let index = 0; index < parts.length; index++) {
    const name = parts[index]!;
    const current = join(parent, name);
    const siblings = await readdir(parent);
    if (siblings.some((entry) => entry !== name && destinationKey(entry) === destinationKey(name))) {
      throw new Error('path-alias');
    }
    let stat;
    try { stat = await lstat(current); } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT' && (parent === root || parent.startsWith(root + sep))) {
        return { content: null, checksum: null };
      }
      throw new Error('unavailable-root-or-path');
    }
    if (stat.isSymbolicLink()) throw new Error('symlink');
    if (index < parts.length - 1) {
      if (!stat.isDirectory()) throw new Error('not-a-directory');
      parent = current;
      continue;
    }
    if (!stat.isFile() || stat.nlink !== 1) throw new Error('not-an-independent-file');
    const handle = await open(current, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const before = await handle.stat();
      if (!before.isFile() || before.ino !== stat.ino || before.dev !== stat.dev || before.nlink !== 1) {
        throw new Error('snapshot-changed');
      }
      const bytes = await handle.readFile();
      const after = await handle.stat();
      if (before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs || before.size !== after.size) {
        throw new Error('snapshot-changed');
      }
      const content = bytes.toString('utf8');
      if (!Buffer.from(content, 'utf8').equals(bytes)) throw new Error('not-utf8');
      return { content, checksum: contentChecksum(content) };
    } finally { await handle.close(); }
  }
  throw new Error('invalid-destination');
}
