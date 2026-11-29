import type { InstallationManifest } from './manifest.js';

export function assertOpenCodeOwnership(manifest: InstallationManifest): void {
  if (manifest.tools.length !== 1 || manifest.tools[0] !== 'opencode' || manifest.files.length === 0 || manifest.files.some((file) =>
    file.root !== 'installation' || file.ownership !== 'file' || file.tools.length !== 1 || file.tools[0] !== 'opencode' ||
    !/^\.opencode\/(?:agents\/koard-[a-z][a-z0-9-]*\.md|skills\/koard-[a-z][a-z0-9-]*\/SKILL\.md)$/.test(file.path))) {
    throw new Error('Unsupported OpenCode installation.');
  }
}
