import { expect, test, vi } from 'vitest';
import { mkdtemp, realpath, readdir, rm } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { parseCore } from '../../src/core/parse.js';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';
import { readControlSnapshot, readSnapshot } from '../../src/services/snapshot.js';

vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>();
  return { ...fs, link: async (from: string, to: string) => {
    if (to.endsWith(`${sep}manifest.json`)) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' });
    return fs.link(from, to);
  } };
});

test('rolls back verified staging when manifest publication fails', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'manifest-rollback-')));
  try {
    const core = parseCore([{ kind: 'skills', path: 'skills/check/SKILL.md',
      content: '---\nname: check\ndescription: Check changes\n---\nVerify changes.\n' }]);
    const installation = await prepareOpenCodeInstallation({ root, core, scope: 'project', version: '0.1.0' });
    await expect(installation.apply()).rejects.toThrow('Installation failed; rollback complete.');
    expect(await readdir(join(root, '.koard-kit'))).toEqual([]);
    expect(await readdir(root)).toEqual(['.koard-kit']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('control staging access does not admit arbitrary paths or relax managed paths', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'control-boundary-')));
  try {
    for (const name of ['../manifest.json', 'other.json', 'manifest.json.koard-invalid.tmp', 'pending.json.koard-12345678-1234-4123-8123-123456789abc.tmp']) {
      await expect(readControlSnapshot(root, name)).rejects.toThrow('Invalid control file.');
    }
    await expect(readSnapshot(root, '.koard-kit/manifest.json')).rejects.toThrow('Expected a safe relative managed path.');
  } finally { await rm(root, { recursive: true, force: true }); }
});
