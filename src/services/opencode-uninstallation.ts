import { constants } from 'node:fs';
import { lstat, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { parseManifest, selectInstallationTools } from './manifest.js';
import { createInstallationPlan, revalidatePlan } from './planner.js';
import { contentChecksum, readControlSnapshot, readSnapshot } from './snapshot.js';
import { validateRoot } from './paths.js';

interface ApplyOptions {
  signal?: AbortSignal;
  onProgress?: (path: string) => void | Promise<void>;
}

export async function prepareOpenCodeUninstallation(input: { root: string; scope: string; tools: readonly string[] }) {
  const { root, scope, tools } = input;
  validateRoot(root);
  if (scope !== 'project' || tools.length !== 1 || tools[0] !== 'opencode') {
    throw new Error('Only OpenCode project uninstallation is available.');
  }
  const context = { scope: 'project' as const, roots: { installation: root } };
  const control = (name: 'manifest.json' | 'pending.json') => readControlSnapshot(root, name);
  if ((await control('pending.json')).content !== null) throw new Error('Uninstallation recovery is pending.');
  const previous = await control('manifest.json');
  if (previous.content === null) throw new Error('No project installation manifest found.');
  const manifest = parseManifest(previous.content, context);
  selectInstallationTools(manifest, scope, tools);
  if (manifest.tools.length !== 1 || manifest.files.length === 0 || manifest.files.some((file) =>
    file.root !== 'installation' || file.ownership !== 'file' || file.tools.length !== 1 || file.tools[0] !== 'opencode' ||
    !/^\.opencode\/(?:agents\/koard-[a-z][a-z0-9-]*\.md|skills\/koard-[a-z][a-z0-9-]*\/SKILL\.md)$/.test(file.path))) {
    throw new Error('Unsupported OpenCode installation.');
  }
  const plan = await createInstallationPlan({ context, tools, intent: 'uninstall', manifest: previous.content, desired: [] });
  async function unchangedManifest() {
    if ((await control('manifest.json')).checksum !== previous.checksum) throw new Error('Manifest snapshot changed.');
  }
  return {
    plan: structuredClone(plan),
    async apply(options: ApplyOptions = {}) {
      if (options.signal?.aborted) return { status: 'cancelled' as const };
      if (typeof constants.O_NOFOLLOW !== 'number') throw new Error('Safe uninstallation is unavailable on this platform.');
      if ((await control('pending.json')).content !== null) throw new Error('Uninstallation recovery is pending.');
      await unchangedManifest();
      await revalidatePlan(plan);
      const backups = await Promise.all(plan.operations.map(async (operation) => {
        const snapshot = await readSnapshot(root, operation.path);
        if (operation.action !== 'remove' || snapshot.content === null || snapshot.checksum !== operation.expectedChecksum) {
          throw new Error('Plan snapshot changed.');
        }
        const stat = await lstat(join(root, operation.path));
        return { path: operation.path, content: snapshot.content, checksum: snapshot.checksum, mode: stat.mode & 0o777,
          dev: stat.dev, ino: stat.ino };
      }));
      const journal = JSON.stringify({ schemaVersion: 1, intent: 'uninstall', transaction: randomUUID(), root,
        manifest: previous.content, files: backups }) + '\n';
      const pendingPath = join(root, '.koard-kit/pending.json');
      const handle = await open(pendingPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
      const identity = await handle.stat();
      // A failed journal write deliberately leaves a reservation for manual recovery.
      try { await handle.writeFile(journal, 'utf8'); await handle.sync(); } finally { await handle.close(); }
      async function journalIntact() {
        const snapshot = await control('pending.json');
        const stat = await lstat(pendingPath);
        if (snapshot.checksum !== contentChecksum(journal) || stat.dev !== identity.dev || stat.ino !== identity.ino) {
          throw new Error('Uninstallation journal changed.');
        }
      }
      const removed: typeof backups = [];
      let committed = false;
      const cancelled = () => { if (options.signal?.aborted) throw new Error('Uninstallation cancelled.'); };
      try {
        await revalidatePlan(plan);
        for (const file of backups) {
          cancelled(); await journalIntact(); await unchangedManifest();
          const snapshot = await readSnapshot(root, file.path);
          const stat = await lstat(join(root, file.path));
          if (snapshot.checksum !== file.checksum || stat.dev !== file.dev || stat.ino !== file.ino ||
            (stat.mode & 0o777) !== file.mode) throw new Error('Plan snapshot changed.');
          await unlink(join(root, file.path));
          removed.push(file);
          await options.onProgress?.(file.path);
        }
        cancelled(); await journalIntact(); await unchangedManifest();
        for (const file of backups) {
          if ((await readSnapshot(root, file.path)).content !== null) throw new Error('Removed path changed.');
        }
        await unlink(join(root, '.koard-kit/manifest.json'));
        committed = true;
        await journalIntact();
        await unlink(pendingPath);
        return { status: 'uninstalled' as const };
      } catch (error) {
        if (committed) throw new Error('Uninstallation recovery is pending.', { cause: error });
        try {
          await journalIntact(); await unchangedManifest();
          for (const file of removed) {
            if ((await readSnapshot(root, file.path)).content !== null) throw new Error('Removed path changed.');
            const restored = await open(join(root, file.path), constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, file.mode);
            try { await restored.writeFile(file.content, 'utf8'); await restored.chmod(file.mode); await restored.sync(); }
            finally { await restored.close(); }
          }
          await journalIntact();
          await unlink(pendingPath);
        } catch (failure) { throw new Error('Uninstallation recovery is pending.', { cause: failure }); }
        if (options.signal?.aborted) return { status: 'cancelled' as const };
        throw new Error('Uninstallation failed; rollback complete.', { cause: error });
      }
    },
  };
}
