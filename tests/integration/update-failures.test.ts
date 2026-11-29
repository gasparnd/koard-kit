import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { mkdtemp, realpath, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseCore } from '../../src/core/parse.js';
import { prepareOpenCodeInstallation } from '../../src/services/opencode-installation.js';
import { prepareOpenCodeUninstallation } from '../../src/services/opencode-uninstallation.js';
import { prepareOpenCodeUpdate } from '../../src/services/opencode-update.js';

const fault = vi.hoisted(() => ({ mode: '' }));
vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>();
  return { ...fs, open: async (...args: Parameters<typeof fs.open>) => {
    const handle = await fs.open(...args);
    if (fault.mode === 'partial' && String(args[0]).endsWith('koard-check/SKILL.md') && typeof args[1] === 'number' && (args[1] & 1)) {
      handle.writeFile = async () => { await handle.write('partial'); throw new Error('Injected write failure'); };
    }
    return handle;
  }, unlink: async (path: Parameters<typeof fs.unlink>[0]) => {
    if (fault.mode === 'cleanup' && String(path).endsWith('/pending.json')) throw new Error('Injected cleanup failure');
    return fs.unlink(path);
  } };
});

const core = (body: string) => parseCore([{ kind: 'skills', path: 'skills/check/SKILL.md', content: `---\nname: check\ndescription: Check\n---\n${body}\n` }]);
let root: string;
beforeEach(async () => {
  fault.mode = '';
  root = await realpath(await mkdtemp(join(tmpdir(), 'update-failures-')));
  await (await prepareOpenCodeInstallation({ root, scope: 'project', version: '0.1.0', core: core('old') })).apply();
});
afterEach(async () => { fault.mode = ''; await rm(root, { recursive: true, force: true }); });
const prepare = () => prepareOpenCodeUpdate({ root, scope: 'project', tools: ['opencode'], version: '0.2.0', core: core('new') });

test.each(['partial', 'cleanup'])('%s failure preserves recovery evidence and blocks every lifecycle action', async (mode) => {
  const prepared = await prepare();
  fault.mode = mode;
  await expect(prepared.apply()).rejects.toThrow('Update recovery is pending.');
  fault.mode = '';
  expect(await readFile(join(root, '.koard-kit/pending.json'), 'utf8')).toContain('"intent":"update"');
  const manifest = JSON.parse(await readFile(join(root, '.koard-kit/manifest.json'), 'utf8'));
  expect(manifest.coreVersion).toBe(mode === 'cleanup' ? '0.2.0' : '0.1.0');
  const bytes = await readFile(join(root, '.opencode/skills/koard-check/SKILL.md'), 'utf8');
  if (mode === 'partial') expect(bytes).toBe('partial');
  else expect(bytes).toContain('new');
  await expect(prepare()).rejects.toThrow('recovery is pending');
  await expect(prepareOpenCodeInstallation({ root, scope: 'project', version: '0.2.0', core: core('new') })).rejects.toThrow('recovery is pending');
  await expect(prepareOpenCodeUninstallation({ root, scope: 'project', tools: ['opencode'] })).rejects.toThrow('recovery is pending');
});

test('a second prepared updater cannot acquire the live reservation', async () => {
  const first = await prepare(); const second = await prepare();
  let release!: () => void; let started!: () => void;
  const ready = new Promise<void>((resolve) => { started = resolve; });
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const updating = first.apply({ onProgress: async () => { started(); await gate; } });
  await ready;
  try { await expect(second.apply()).rejects.toThrow('recovery is pending'); }
  finally { release(); }
  expect((await updating).status).toBe('updated');
  expect((await (await prepare()).apply()).status).toBe('unchanged');
});
