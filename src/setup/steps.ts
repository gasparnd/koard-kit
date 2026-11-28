import type { SetupPrompts, SetupStep } from './context.js';

export function createSetupSteps(prompts: SetupPrompts): SetupStep[] {
  return [
    {
      id: 'providers',
      async execute(context) {
        const providers = await prompts.selectProviders();
        if (providers === null) return null;
        if (providers.length === 0) throw new Error('Select at least one tool.');
        return { ...context, providers };
      },
    },
    {
      id: 'scope',
      async execute(context) {
        const scope = await prompts.selectScope();
        return scope === null ? null : { ...context, scope };
      },
    },
  ];
}
