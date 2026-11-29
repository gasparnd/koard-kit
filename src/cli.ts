#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { runCli } from './program.js';
import { terminalPrompts } from './setup/prompts.js';

const metadata = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

process.exitCode = await runCli(process.argv.slice(2), {
  version: metadata.version,
  stdout: (text) => { process.stdout.write(text); },
  stderr: (text) => { process.stderr.write(text); },
  interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  prompts: terminalPrompts,
  cwd: process.cwd(),
});
