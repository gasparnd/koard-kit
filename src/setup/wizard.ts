import type { SetupContext, SetupResult, SetupStep } from './context.js';

export async function runWizard(steps: readonly SetupStep[]): Promise<SetupResult> {
  let context: SetupContext = { providers: [], scope: null };
  for (const step of steps) {
    const next = await step.execute(context);
    if (next === null) return { status: 'cancelled' };
    context = next;
  }
  return { status: 'completed', context };
}
