import { expect, test, vi } from 'vitest';
import { runCli } from '../../src/program.js';
import { createSetupSteps } from '../../src/setup/steps.js';
import { runWizard } from '../../src/setup/wizard.js';
import type { SetupPrompts, SetupStep } from '../../src/setup/context.js';

function prompts(): SetupPrompts {
  return {
    selectProviders: vi.fn<SetupPrompts['selectProviders']>(async () => ['codex', 'opencode']),
    selectScope: vi.fn<SetupPrompts['selectScope']>(async () => 'project'),
  };
}

test.each(['global', 'project'] as const)('collects multiple tools and %s scope', async (scope) => {
  const input = prompts();
  input.selectScope = vi.fn(async () => scope);
  const result = await runWizard(createSetupSteps(input));
  expect(result).toEqual({ status: 'completed', context: { providers: ['codex', 'opencode'], scope } });
});

test('runs registered steps sequentially with shared context', async () => {
  const steps = createSetupSteps(prompts());
  const seen: string[] = [];
  const extra: SetupStep = {
    id: 'future-step',
    async execute(context) {
      seen.push(context.providers.join(','), context.scope ?? 'missing');
      return context;
    },
  };
  const result = await runWizard([...steps, extra]);
  expect(result.status).toBe('completed');
  expect(seen).toEqual(['codex,opencode', 'project']);
});

test('stops before subsequent steps when tool selection is cancelled', async () => {
  const input = prompts();
  input.selectProviders = vi.fn(async () => null);
  expect(await runWizard(createSetupSteps(input))).toEqual({ status: 'cancelled' });
  expect(input.selectScope).not.toHaveBeenCalled();
});

test('discards partial selection when scope selection is cancelled', async () => {
  const input = prompts();
  input.selectScope = vi.fn(async () => null);
  expect(await runWizard(createSetupSteps(input))).toEqual({ status: 'cancelled' });
});

test('requires at least one tool', async () => {
  const input = prompts();
  input.selectProviders = vi.fn(async () => []);
  await expect(runWizard(createSetupSteps(input))).rejects.toThrow('Select at least one tool.');
  expect(input.selectScope).not.toHaveBeenCalled();
});

test('reports collected choices without claiming installation success', async () => {
  const stdout = vi.fn();
  const stderr = vi.fn();
  const code = await runCli(['setup'], {
    version: '0.1.0', stdout, stderr, interactive: true, prompts: prompts(),
  });
  expect(code).toBe(1);
  expect(stdout.mock.calls.flat().join('')).toContain('Tools: Codex, OpenCode');
  expect(stdout.mock.calls.flat().join('')).toContain('Scope: project');
  expect(stderr).toHaveBeenCalledWith('Only single-tool OpenCode, Codex or Claude Code project installation is available. No files were changed.\n');
});

test.each(['selectProviders', 'selectScope'] as const)('returns cancellation exit code from %s', async (step) => {
  const input = prompts();
  input[step] = vi.fn(async () => null);
  const stdout = vi.fn();
  const stderr = vi.fn();
  const code = await runCli(['setup'], { version: '0.1.0', stdout, stderr, interactive: true, prompts: input });
  expect(code).toBe(130);
  expect(stdout).not.toHaveBeenCalled();
  expect(stderr).toHaveBeenCalledWith('Setup cancelled. No files were changed.\n');
});

test('reports prompt failure without continuing', async () => {
  const input = prompts();
  input.selectProviders = vi.fn(async () => { throw new Error('Prompt failed.'); });
  const stderr = vi.fn();
  const code = await runCli(['setup'], { version: '0.1.0', stdout: vi.fn(), stderr, interactive: true, prompts: input });
  expect(code).toBe(1);
  expect(stderr).toHaveBeenCalledWith('Prompt failed.\n');
  expect(input.selectScope).not.toHaveBeenCalled();
});
