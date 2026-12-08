import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClass } from '../../components/ui/Button';
import { SplitShell } from '../../components/layout/SplitShell';
import { cn } from '../../lib/cn';
import { BuyerPreview } from './BuyerPreview';
import { StepList } from './StepList';
import type { StepContext } from './steps';

export interface FooterAction {
  label: string;
  /** Link target; omit for a submit button. */
  to?: string;
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export interface StepFrameProps {
  ctx: StepContext;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  /** The main button. Without `to` it submits the step form. */
  primary: FooterAction;
  /** Optional ghost button under the main one. */
  secondary?: FooterAction;
  onSubmit?: () => void;
}

function Corner({ ctx }: { ctx: StepContext }) {
  switch (ctx.step.corner) {
    case 'required':
      return <Badge tone="accent">Required</Badge>;
    case 'optional':
      return <Badge>Optional</Badge>;
    case 'review':
      return <Badge>Review</Badge>;
    case 'skip':
      return (
        <Link to={ctx.nextPath} className={buttonClass({ variant: 'ghost' })}>
          Skip
        </Link>
      );
  }
}

function FooterButton({ action, variant }: { action: FooterAction; variant: 'primary' | 'ghost' }) {
  if (action.to) {
    return (
      <Link to={action.to} onClick={action.onClick} className={cn(buttonClass({ variant }), 'w-full lg:w-auto lg:min-w-40')}>
        {action.label}
      </Link>
    );
  }
  return (
    <Button
      type={variant === 'primary' ? 'submit' : 'button'}
      variant={variant}
      className="w-full lg:w-auto lg:min-w-40"
      loading={action.loading}
      disabled={action.disabled}
      onClick={variant === 'primary' ? undefined : action.onClick}
    >
      {action.label}
    </Button>
  );
}

/**
 * The frame every onboarding step shares (Figma "Onboarding / ... / Step N"): top bar with Back,
 * "Step N of 10", the corner slot and a ten-segment progress bar; the body; and a footer with the
 * main button and an optional ghost button. Phone: as in Figma. Desktop (lg): SplitShell with the
 * step list on the left, the form card on the right, and the buttons inline under the form.
 */
/** Steps with their own chat preview (or nothing to preview yet) skip the live buyer preview column. */
const NO_PREVIEW = new Set(['create-account', 'ai-personality', 'test-ai']);

export function StepFrame({ ctx, title, subtitle, children, primary, secondary, onSubmit }: StepFrameProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSubmit) onSubmit();
    else primary.onClick?.();
  };

  return (
    <SplitShell aside={<StepList ctx={ctx} />} preview={NO_PREVIEW.has(ctx.step.slug) ? undefined : <BuyerPreview />}>
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-canvas sm:border-x sm:border-line lg:min-h-0 lg:max-w-[560px] lg:rounded-lg lg:border lg:bg-surface"
    >
      <header className="sticky top-0 z-10 flex flex-col gap-2 bg-surface px-6 py-3 lg:static lg:rounded-t-lg lg:px-8 lg:pt-6">
        <div className="flex items-center justify-between gap-2">
          <Link to={ctx.prevPath} className={cn(buttonClass({ variant: 'ghost' }), 'lg:-ml-6')}>
            Back
          </Link>
          <p className="type-caption flex-1 text-center text-fg-secondary lg:invisible">
            Step {ctx.number} of {ctx.total}
          </p>
          <Corner ctx={ctx} />
        </div>
        <div
          className="flex gap-1 lg:hidden"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={ctx.total}
          aria-valuenow={ctx.number}
        >
          {Array.from({ length: ctx.total }, (_, i) => (
            <span
              key={i}
              className={cn(
                'h-1 flex-1 rounded-full',
                i + 1 < ctx.number && 'bg-accent opacity-55',
                i + 1 === ctx.number && 'bg-accent',
                i + 1 > ctx.number && 'bg-subtle',
              )}
            />
          ))}
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-6 lg:px-8 lg:py-4">
        <p className="type-caption uppercase text-link">{ctx.step.eyebrow}</p>
        <h1 className="type-display">{title}</h1>
        {subtitle && <p className="type-body text-fg-secondary">{subtitle}</p>}
        {children}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-1 border-t border-line bg-surface px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:flex-row lg:items-center lg:gap-2 lg:rounded-b-lg lg:px-8 lg:pb-8">
        <FooterButton action={primary} variant="primary" />
        {secondary && <FooterButton action={secondary} variant="ghost" />}
      </footer>
    </form>
    </SplitShell>
  );
}

/** Selectable pill used for "What do you sell?" and "How should it sound?" (Badge styling). */
export function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="type-label mb-2 text-fg">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className={cn(
              'type-caption cursor-pointer rounded-full px-2 py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent',
              o === value ? 'bg-accent-subtle text-link' : 'bg-subtle text-fg-secondary',
            )}
          >
            <input type="radio" className="sr-only" checked={o === value} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Info card used across the steps (surface card, or subtle / accent / success tint). */
export function NoteCard({
  title,
  children,
  tone = 'surface',
}: {
  title?: string;
  children: ReactNode;
  tone?: 'surface' | 'subtle' | 'accent' | 'success';
}) {
  return (
    <div
      className={cn(
        'flex w-full flex-col gap-2 rounded-lg p-4',
        tone === 'surface' && 'border border-line bg-surface',
        tone === 'subtle' && 'bg-subtle',
        tone === 'accent' && 'bg-accent-subtle',
        tone === 'success' && 'gap-1 bg-success-subtle px-4 py-3',
      )}
    >
      {title && <p className={cn('type-subtitle', tone === 'success' ? 'text-success' : 'text-fg')}>{title}</p>}
      <div className="type-body-sm text-fg">{children}</div>
    </div>
  );
}
