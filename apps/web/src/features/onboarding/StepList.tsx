import { ONBOARDING_STEPS, type StepContext } from './steps';
import { cn } from '../../lib/cn';

/** Desktop setup progress: every step with done / current / to-do, for the SplitShell side panel. */
export function StepList({ ctx }: { ctx: StepContext }) {
  return (
    <nav aria-label="Setup steps" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="type-title">Set up your store</p>
        <p className="type-body-sm text-fg-secondary">
          Step {ctx.number} of {ctx.total}
        </p>
      </div>
      <ol className="flex flex-col gap-1">
        {ONBOARDING_STEPS.map((s, i) => {
          const n = i + 1;
          const state = n < ctx.number ? 'done' : n === ctx.number ? 'current' : 'todo';
          return (
            <li
              key={s.slug}
              aria-current={state === 'current' ? 'step' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2',
                state === 'current' && 'bg-accent-subtle',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'type-caption flex size-6 shrink-0 items-center justify-center rounded-full',
                  state === 'done' && 'bg-accent text-fg-inverse',
                  state === 'current' && 'border-2 border-accent text-accent',
                  state === 'todo' && 'bg-subtle text-fg-secondary',
                )}
              >
                {state === 'done' ? (
                  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  n
                )}
              </span>
              <span className={cn('type-label', state === 'current' ? 'text-accent' : state === 'done' ? 'text-fg' : 'text-fg-secondary')}>
                {s.eyebrow}
                {state === 'done' && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
