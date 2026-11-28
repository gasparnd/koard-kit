import type { CoreDefinition } from '../core/types.js';
import type { InstallationScope } from '../setup/context.js';
import { constants } from 'node:fs';
import { link, lstat, mkdir, open, rmdir, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { opencodeAdapter, openCodeRoot } from '../adapters/opencode.js';
import { createInstallationPlan, revalidatePlan } from './planner.js';
import { manifestLocation, parseManifest } from './manifest.js';
import type { ManagedPath } from './manifest.js';
import { validateRelativePath, validateRoot } from './paths.js';
import { contentChecksum, readControlSnapshot, readSnapshot } from './snapshot.js';

export interface OpenCodeInstallationInput {
  readonly core: CoreDefinition;
  readonly scope: InstallationScope;
  readonly root: string;
  readonly globalDirectory?: string;
  readonly version: string;
}
interface ApplyOptions {
  readonly signal?: AbortSignal;
  readonly onProgress?: (path: string) => void | Promise<void>;
}
interface OwnedCreation { path: string; dev: number; ino: number; checksum?: string }
const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

export async function prepareOpenCodeInstallation(input: OpenCodeInstallationInput) {
  const { root, scope, version } = input;
  validateRoot(root);
  if (scope === 'global') validateRelativePath(input.globalDirectory);
  const providerRoot = openCodeRoot(scope, scope === 'project' ? { project: root }
    : { globalConfig: resolve(root, input.globalDirectory!) });
  const prefix = relative(root, providerRoot).split(sep).join('/');
  validateRelativePath(prefix);
  const generated = opencodeAdapter.generate(input.core, scope);
  if (!generated.files.length) throw new Error('Cannot install an empty Core.');
  const context = { scope, roots: { installation: root } };
  const control = (name: 'manifest.json' | 'pending.json') => readControlSnapshot(root, name);
  if ((await control('pending.json')).content !== null) throw new Error('Installation recovery is pending.');
  const previous = await control('manifest.json');
  const desired = generated.files.map((file) => ({ ...file, root: 'installation',
    path: `${prefix}/${file.path}`, tools: ['opencode'], ownership: 'file' as const }));
  const plan = await createInstallationPlan({ context, tools: ['opencode'], intent: 'setup', manifest: previous.content, desired });
  const old = previous.content === null ? null : parseManifest(previous.content, context);
  const next = parseManifest(JSON.stringify({ schemaVersion: 1, ...context, cliVersion: version, coreVersion: version,
    tools: ['opencode'], recovery: 'clean', createdDirectories: old?.createdDirectories ?? [],
    files: desired.map(({ root, path, tools, ownership, content }) => ({ root, path, tools, ownership, checksum: contentChecksum(content) })),
  }), context);
  if (old && JSON.stringify(old) !== JSON.stringify(next) && !plan.conflicts.length) {
    throw new Error('Existing installations require update support.');
  }
  const manifestPath = manifestLocation(scope, scope === 'project' ? { project: root } : { home: root });
  const pendingPath = join(root, '.koard-kit/pending.json');
  async function checkState() {
    if ((await control('pending.json')).content !== null) throw new Error('Installation recovery is pending.');
    if ((await control('manifest.json')).checksum !== previous.checksum) throw new Error('Manifest snapshot changed.');
    await revalidatePlan(plan);
  }
  return {
    plan: structuredClone(plan), files: structuredClone(generated.files), warnings: [...generated.warnings],
    async apply(options: ApplyOptions = {}) {
      if (options.signal?.aborted) return { status: 'cancelled' as const };
      if (typeof constants.O_NOFOLLOW !== 'number') throw new Error('Safe installation is unavailable on this platform.');
      await checkState();
      if (old) return { status: 'unchanged' as const, manifest: old };
      if (plan.operations.some((op) => op.action !== 'create')) throw new Error('Only initial creation is supported.');
      await mkdir(dirname(manifestPath), { mode: 0o700 }).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'EEXIST') throw error;
      });
      await checkState();
      const transaction = randomUUID();
      const journal = JSON.stringify({ schemaVersion: 1, transaction, scope, root, version, files: next.files }) + '\n';
      const reservation = await open(pendingPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
      const stat = await reservation.stat();
      const pending = { path: pendingPath, dev: stat.dev, ino: stat.ino, checksum: contentChecksum(journal) };
      const files: OwnedCreation[] = [];
      const directories: OwnedCreation[] = [];
      const createdDirectories: ManagedPath[] = [];
      let committed = false;
      const cancelled = () => { if (options.signal?.aborted) throw new Error('Installation cancelled.'); };
      async function journalIntact() {
        if ((await control('pending.json')).checksum !== pending.checksum) throw new Error('Installation journal changed.');
      }
      async function removeOwned(file: OwnedCreation) {
        const current = await lstat(file.path);
        if (current.isSymbolicLink() || current.dev !== file.dev || current.ino !== file.ino) throw new Error('Created path changed.');
        if (file.checksum !== undefined) {
          const snapshot = dirname(file.path) === dirname(manifestPath) ? await readControlSnapshot(root, basename(file.path))
            : await readSnapshot(root, relative(root, file.path).split(sep).join('/'));
          if (snapshot.checksum !== file.checksum) throw new Error('Created file changed.');
          await unlink(file.path);
        } else await rmdir(file.path);
      }
      async function publish(path: string, content: string) {
        const temporary = `${path}.koard-${transaction}.tmp`;
        const handle = await open(temporary, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
        const identity = await handle.stat();
        const owned = { path: temporary, dev: identity.dev, ino: identity.ino, checksum: contentChecksum(content) };
        files.push(owned);
        try { await handle.writeFile(content, 'utf8'); await handle.sync(); } finally { await handle.close(); }
        await link(temporary, path);
        files.push({ ...owned, path });
        await unlink(temporary);
        files.splice(files.indexOf(owned), 1);
      }
      try {
        try { await reservation.writeFile(journal, 'utf8'); await reservation.sync(); } finally { await reservation.close(); }
        await revalidatePlan(plan);
        if ((await control('manifest.json')).checksum !== previous.checksum) throw new Error('Manifest snapshot changed.');
        for (const operation of plan.operations) {
          cancelled(); await journalIntact();
          if ((await readSnapshot(root, operation.path)).checksum !== null) throw new Error('Plan snapshot changed.');
          const parts = operation.path.split('/').slice(0, -1);
          for (let end = 1; end <= parts.length; end++) {
            const path = join(root, ...parts.slice(0, end));
            try {
              await mkdir(path, { mode: 0o700 });
              const identity = await lstat(path);
              directories.push({ path, dev: identity.dev, ino: identity.ino });
              createdDirectories.push({ root: 'installation', path: parts.slice(0, end).join('/') });
            } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
            await readSnapshot(root, operation.path);
          }
          if ((await readSnapshot(root, operation.path)).checksum !== null) throw new Error('Plan snapshot changed.');
          await publish(join(root, operation.path), operation.content!);
          await options.onProgress?.(operation.path);
        }
        cancelled(); await journalIntact();
        for (const file of next.files) {
          const path = join(root, file.path);
          const owned = files.find((created) => created.path === path)!;
          const identity = await lstat(path);
          if (identity.dev !== owned.dev || identity.ino !== owned.ino) throw new Error('Installed file identity changed.');
          if ((await readSnapshot(root, file.path)).checksum !== file.checksum) throw new Error('Installed file changed.');
        }
        const manifest = parseManifest(JSON.stringify({ ...next, createdDirectories }), context);
        if ((await control('manifest.json')).content !== null) throw new Error('Manifest snapshot changed.');
        await publish(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
        committed = true;
        await removeOwned(pending);
        return { status: 'installed' as const, manifest };
      } catch (error) {
        if (committed) throw new Error('Installation recovery is pending.', { cause: error });
        let recovered = true;
        for (const file of [...files, ...directories].sort((a, b) => b.path.length - a.path.length)) {
          try { await removeOwned(file); } catch (failure) { if (!isMissing(failure)) recovered = false; }
        }
        if (recovered) {
          try { await removeOwned(pending); } catch { recovered = false; }
        }
        if (!recovered) throw new Error('Installation recovery is pending.', { cause: error });
        if (options.signal?.aborted) return { status: 'cancelled' as const };
        throw new Error('Installation failed; rollback complete.', { cause: error });
      }
    },
  };
}
