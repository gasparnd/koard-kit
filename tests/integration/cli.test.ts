import { mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';

const executable = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
let root: string;
let home: string;
let project: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'koard-kit-cli-'));
  home = join(root, 'home');
  project = join(root, 'project');
  mkdirSync(home);
  mkdirSync(project);
});

afterEach(() => {
  try {
    expect(readdirSync(home)).toEqual([]);
    expect(readdirSync(project)).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

function run(...args: string[]) {
  return spawnSync(process.execPath, [executable, ...args], {
    cwd: project,
    encoding: 'utf8',
    timeout: 5_000,
    env: {
      HOME: home,
      USERPROFILE: home,
      XDG_CONFIG_HOME: join(home, '.config'),
      NO_COLOR: '1',
    },
  });
}

test('prints help with every MVP command without changing the filesystem', () => {
  const result = run('--help');
  expect(result.status).toBe(0);
  expect(result.stderr).toBe('');
  for (const word of ['koard-kit', 'setup', 'update', 'uninstall', '--version']) {
    expect(result.stdout).toContain(word);
  }
});

test('prints the package version', () => {
  const result = run('--version');
  expect(result.status).toBe(0);
  expect(result.stderr).toBe('');
  expect(result.stdout).toBe('0.1.0\n');
});

test('prints help when no command is supplied', () => {
  const result = run();
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Usage: koard-kit');
  expect(result.stderr).toBe('');
});

test.each(['setup', 'update', 'uninstall'])('%s has help without running its action', (command) => {
  const result = run(command, '--help');
  expect(result.status).toBe(0);
  expect(result.stdout).toContain(`Usage: koard-kit ${command}`);
  expect(result.stderr).toBe('');
});

test.each(['update'])('%s reports unavailable persistence honestly', (command) => {
  const result = run(command);
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toContain(`${command} is not implemented yet. No files were changed.`);
});

test('rejects non-interactive uninstall without inferring selection', () => {
  const result = run('uninstall');
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toContain('Uninstall requires an interactive terminal.');
});

test('rejects non-interactive setup instead of hanging', () => {
  const result = run('setup');
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toContain('Setup requires an interactive terminal.');
});

test('rejects unknown commands without running setup', () => {
  const result = run('unknown');
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toContain("unknown command 'unknown'");
});

test.each([
  ['--help'], ['--version'],
  ['setup', '--help'], ['update', '--help'], ['uninstall', '--help'],
])('rejects unknown options alongside %j', (...args) => {
  const result = run(...args, '--nonsense');
  expect(result.status).toBe(1);
  expect(result.stdout).toBe('');
  expect(result.stderr).toBe("error: unknown option '--nonsense'\n");
});
