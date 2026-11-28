import type { GeneratedFile } from '../adapters/adapter.js';
import type { ManagedFile, ManifestContext } from './manifest.js';
import { parseManifest, selectInstallationTools } from './manifest.js';
import { destinationKey, managedDestination } from './paths.js';
import { planSharedInstructions } from './shared-instructions.js';
import { contentChecksum, readSnapshot } from './snapshot.js';

export interface DesiredFile extends Pick<GeneratedFile, 'path' | 'content'> {
  readonly root: string;
  readonly tools: readonly string[];
  readonly ownership: 'file' | 'block';
}
export interface PlanningInput {
  readonly context: ManifestContext;
  readonly tools: readonly string[];
  readonly intent: 'setup' | 'update' | 'uninstall';
  readonly manifest: string | null;
  readonly desired: readonly DesiredFile[];
  readonly consents?: readonly { readonly path: string; readonly fileChecksum: string | null }[];
}
export interface PlanOperation extends Omit<ManagedFile, 'checksum'> {
  readonly action: 'create' | 'replace' | 'remove' | 'unchanged';
  readonly content: string | null;
  readonly checksum: string | null;
  readonly expectedChecksum: string | null;
}
export interface InstallationPlan {
  readonly context: ManifestContext;
  readonly operations: readonly PlanOperation[];
  readonly conflicts: readonly { readonly path: string; readonly reason: string }[];
}
export async function createInstallationPlan(input: PlanningInput): Promise<InstallationPlan> {
  if (!['setup', 'update', 'uninstall'].includes(input.intent) ||
    (input.intent === 'uninstall' && input.desired.length > 0) ||
    (input.intent !== 'setup' && input.manifest === null)) throw new Error('Invalid planning request.');
  const proposed = parseManifest(JSON.stringify({
    schemaVersion: 1, cliVersion: '0.0.0', coreVersion: '0.0.0', ...input.context,
    tools: input.tools, createdDirectories: [], recovery: 'clean',
    files: input.desired.map(({ content, root, path, tools, ownership }) => {
      if (typeof content !== 'string') throw new Error('Invalid generated content.');
      return { root, path, tools, ownership, checksum: contentChecksum(content) };
    }),
  }), input.context);
  const previous = input.manifest === null ? null : parseManifest(input.manifest, input.context);
  if (previous?.recovery === 'pending') throw new Error('Installation recovery is pending.');
  const selected = selectInstallationTools(input.intent === 'setup' ? proposed : previous!, input.context.scope, input.tools);
  const context = { scope: input.context.scope, roots: { ...input.context.roots } };
  const destination = (file: { root: string; path: string }) => managedDestination(context.roots[file.root]!, file.path);
  const key = (file: { root: string; path: string }) => destinationKey(destination(file));
  const desired = new Map(input.desired.map((file) => [key(file), file]));
  const owned = new Map((previous?.files ?? []).map((file) => [key(file), file]));
  // Validate against retained records too, including owners outside the selection.
  parseManifest(JSON.stringify({ ...proposed, tools: [...new Set([...proposed.tools, ...(previous?.tools ?? [])])],
    files: [...proposed.files, ...(previous?.files ?? []).filter((file) => !desired.has(key(file)))],
    createdDirectories: previous?.createdDirectories ?? [],
  }), context);
  const targets = new Map(desired);
  if (input.intent !== 'setup') {
    for (const [id, file] of owned) {
      if (!targets.has(id) && file.tools.every((tool) => selected.includes(tool))) {
        targets.set(id, { ...file, content: '' });
      }
    }
  }
  const operations: PlanOperation[] = [];
  const conflicts: { path: string; reason: string }[] = [];
  for (const [id, file] of [...targets].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    const path = destination(file);
    const old = owned.get(id);
    const wanted = desired.get(id);
    try {
      if (old && destination(old) !== path) throw new Error('path-alias');
      if (old && old.ownership !== file.ownership) throw new Error('ownership-change');
      const current = await readSnapshot(context.roots[file.root]!, file.path);
      let content: string | null;
      let checksum: string | null;
      if (file.ownership === 'block') {
        const consent = input.consents?.find((entry) => entry.path === path);
        const block = planSharedInstructions({ path, current: current.content, desiredBody: wanted?.content ?? null,
          ownedBlockChecksum: old?.checksum ?? null, ...(consent ? { consent } : {}),
        });
        if (block.status === 'conflict') throw new Error(block.reason);
        content = block.content;
        checksum = block.blockChecksum;
      } else {
        if (!old && current.content !== null) throw new Error('unowned-file');
        if (old && current.content === null) throw new Error('missing-owned-file');
        if (old && current.checksum !== old.checksum) throw new Error('modified-file');
        content = wanted?.content ?? null;
        checksum = content === null ? null : contentChecksum(content);
      }
      const action = content === current.content ? 'unchanged' : content === null ? 'remove' : current.content === null ? 'create' : 'replace';
      if (action !== 'unchanged' && old?.tools.some((tool) => !selected.includes(tool))) throw new Error('unselected-owner');
      operations.push({ root: file.root, path: file.path, ownership: file.ownership,
        tools: [...new Set([...(old?.tools ?? []), ...file.tools])].sort(),
        action, content, checksum, expectedChecksum: current.checksum });
    } catch (error) {
      conflicts.push({ path, reason: error instanceof Error ? error.message : 'unavailable-destination' });
    }
  }
  return { context, operations: conflicts.length ? [] : operations, conflicts };
}

export async function revalidatePlan(plan: InstallationPlan): Promise<void> {
  if (plan.conflicts.length) throw new Error('Cannot apply a conflicting plan.');
  for (const operation of plan.operations) {
    const current = await readSnapshot(plan.context.roots[operation.root]!, operation.path);
    if (current.checksum !== operation.expectedChecksum) throw new Error('Plan snapshot changed.');
  }
}
