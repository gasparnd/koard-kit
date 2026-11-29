import type { CoreDefinition } from '../core/types.js';
import { constants } from 'node:fs';
import { lstat, mkdir, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { opencodeAdapter } from '../adapters/opencode.js';
import { parseManifest, selectInstallationTools } from './manifest.js';
import { assertOpenCodeOwnership } from './opencode-ownership.js';
import { createInstallationPlan, revalidatePlan } from './planner.js';
import { contentChecksum, readControlSnapshot, readSnapshot } from './snapshot.js';
import { validateRoot } from './paths.js';

interface ApplyOptions { signal?: AbortSignal; onProgress?: (path: string) => void | Promise<void> }
interface State { content: string; checksum: string; mode: number; dev: number; ino: number }

export async function prepareOpenCodeUpdate(input: { root: string; scope: string; tools: readonly string[]; version: string; core: CoreDefinition }) {
  const { root, scope, tools, version } = input;
  validateRoot(root);
  if (scope !== 'project' || tools.length !== 1 || tools[0] !== 'opencode') throw new Error('Only OpenCode project update is available.');
  const manifestPath = '.koard-kit/manifest.json';
  const pendingPath = '.koard-kit/pending.json';
  async function capture(path: string): Promise<State | null> {
    const snapshot = path === manifestPath || path === pendingPath
      ? await readControlSnapshot(root, path.slice('.koard-kit/'.length)) : await readSnapshot(root, path);
    if (snapshot.content === null) return null;
    const stat = await lstat(join(root, path));
    return { content: snapshot.content, checksum: snapshot.checksum!, mode: stat.mode & 0o777, dev: stat.dev, ino: stat.ino };
  }
  async function check(path: string, expected: State | null) {
    const actual = await capture(path);
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Update snapshot changed.');
  }
  if (await capture(pendingPath)) throw new Error('Update recovery is pending.');
  const previous = await capture(manifestPath);
  if (!previous) throw new Error('No project installation manifest found.');
  const context = { scope: 'project' as const, roots: { installation: root } };
  const old = parseManifest(previous.content, context);
  selectInstallationTools(old, scope, tools); assertOpenCodeOwnership(old);
  const generated = opencodeAdapter.generate(input.core, 'project');
  const desired = generated.files.map((file) => ({ ...file, path: `.opencode/${file.path}`, root: 'installation', tools: ['opencode'], ownership: 'file' as const }));
  const next = parseManifest(JSON.stringify({ ...old, cliVersion: version, coreVersion: version,
    files: desired.map(({ content, ...file }) => ({ root: file.root, path: file.path, tools: file.tools, ownership: file.ownership, checksum: contentChecksum(content) })),
  }), context);
  assertOpenCodeOwnership(next);
  const plan = await createInstallationPlan({ context, tools, intent: 'update', manifest: previous.content, desired });
  const originals = new Map<string, State | null>([[manifestPath, previous]]);
  for (const operation of plan.operations) {
    const state = await capture(operation.path);
    if ((state?.checksum ?? null) !== operation.expectedChecksum) throw new Error('Update snapshot changed.');
    originals.set(operation.path, state);
  }
  const unchanged = JSON.stringify(old) === JSON.stringify(next) && plan.operations.every((op) => op.action === 'unchanged');
  return {
    plan: structuredClone(plan), warnings: [...generated.warnings], previousVersion: old.coreVersion,
    async apply(options: ApplyOptions = {}) {
      if (options.signal?.aborted) return { status: 'cancelled' as const };
      if (typeof constants.O_NOFOLLOW !== 'number') throw new Error('Safe update is unavailable on this platform.');
      if (await capture(pendingPath)) throw new Error('Update recovery is pending.');
      await revalidatePlan(plan);
      for (const [path, state] of originals) await check(path, state);
      if (unchanged) return { status: 'unchanged' as const };
      const journal = JSON.stringify({ schemaVersion: 1, intent: 'update', transaction: randomUUID(), root,
        originals: Object.fromEntries(originals), version }) + '\n';
      const reservation = await open(join(root, pendingPath), constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
      try { await reservation.writeFile(journal, 'utf8'); await reservation.sync(); } finally { await reservation.close(); }
      const pending = await capture(pendingPath);
      if (!pending || pending.checksum !== contentChecksum(journal)) throw new Error('Update recovery is pending.');
      const current = new Map(originals);
      const createdDirectories = [...next.createdDirectories];
      const touched = new Set<string>();
      let uncertainWrite = false;
      let committed = false;
      const cancelled = () => { if (options.signal?.aborted) throw new Error('Update cancelled.'); };
      async function writeExclusive(path: string, content: string, mode: number) {
        await check(path, null);
        const handle = await open(join(root, path), constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, mode);
        uncertainWrite = true;
        try {
          await handle.writeFile(content, 'utf8'); await handle.chmod(mode); await handle.sync();
          const stat = await handle.stat();
          current.set(path, { content, checksum: contentChecksum(content), mode, dev: stat.dev, ino: stat.ino });
        } finally { await handle.close(); }
        uncertainWrite = false;
        touched.add(path);
      }
      try {
        for (const operation of plan.operations) {
          cancelled(); await check(pendingPath, pending); await check(manifestPath, previous);
          await check(operation.path, originals.get(operation.path)!);
          if (operation.action === 'unchanged') continue;
          if (operation.action === 'create') {
            const parts = operation.path.split('/').slice(0, -1);
            for (let end = 1; end <= parts.length; end++) {
              const path = parts.slice(0, end).join('/');
              try { await mkdir(join(root, path), { mode: 0o700 }); createdDirectories.push({ root: 'installation', path }); }
              catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
              await readSnapshot(root, operation.path);
            }
          } else {
            await unlink(join(root, operation.path)); current.set(operation.path, null); touched.add(operation.path);
          }
          if (operation.content !== null) await writeExclusive(operation.path, operation.content, originals.get(operation.path)?.mode ?? 0o600);
          await options.onProgress?.(operation.path);
        }
        cancelled(); await check(pendingPath, pending);
        for (const [path, state] of current) await check(path, state);
        const finalManifest = JSON.stringify(parseManifest(JSON.stringify({ ...next, createdDirectories }), context), null, 2) + '\n';
        await unlink(join(root, manifestPath)); current.set(manifestPath, null); touched.add(manifestPath);
        await writeExclusive(manifestPath, finalManifest, previous.mode);
        committed = true;
        await check(pendingPath, pending); await unlink(join(root, pendingPath));
        return { status: 'updated' as const };
      } catch (error) {
        if (committed || uncertainWrite) throw new Error('Update recovery is pending.', { cause: error });
        try {
          await check(pendingPath, pending);
          await check(manifestPath, current.get(manifestPath)!);
          for (const path of [...touched].reverse()) {
            await check(path, current.get(path)!);
            if (current.get(path)) { await unlink(join(root, path)); current.set(path, null); }
            const original = originals.get(path);
            if (original) await writeExclusive(path, original.content, original.mode);
          }
          for (const path of touched) await check(path, current.get(path)!);
          await check(manifestPath, current.get(manifestPath)!);
          await check(pendingPath, pending); await unlink(join(root, pendingPath));
        } catch (failure) { throw new Error('Update recovery is pending.', { cause: failure }); }
        if (options.signal?.aborted) return { status: 'cancelled' as const };
        throw new Error('Update failed; rollback complete.', { cause: error });
      }
    },
  };
}
