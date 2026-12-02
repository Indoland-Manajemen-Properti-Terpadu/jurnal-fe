import type { JourneyStepData } from '@/module/purchases/domain/documentChain';

/** Keep completion in order: an unfinished or skipped stage blocks every later completion. */
export const enforceCompletionPrefix = (steps: JourneyStepData[]): JourneyStepData[] => {
  let prefixComplete = true;
  const orderedSteps = steps.map((step) => {
    if (step.state === 'skipped') {
      prefixComplete = false;
      return step;
    }

    if (step.state !== 'done') {
      prefixComplete = false;
      return step;
    }

    return prefixComplete ? step : { ...step, state: 'todo' as const };
  });
  const nextIndex = orderedSteps.findIndex((step) => step.state === 'todo');

  return orderedSteps.map((step, index) =>
    step.state === 'todo' && index === nextIndex ? { ...step, state: 'next' as const } : step
  );
};
