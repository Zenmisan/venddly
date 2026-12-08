import { Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/**
 * VendorMind's AI advisor card: accent wash, sparkle tile, a badge, and the AI's text set off by an
 * accent bar. `children` holds actions or the "Ask" box. Show only real AI output here.
 */
export function AiCard({
  title,
  subtitle,
  badge,
  text,
  aside,
  children,
  className,
}: {
  title: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  /** The AI-written text. */
  text?: ReactNode;
  /** Top-right slot, e.g. a refresh button. */
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-xl border border-accent/30 bg-linear-to-br from-accent-subtle via-surface to-surface p-5 shadow-md',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-fg-inverse shadow-accent">
          <Sparkles className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-subtitle text-fg">{title}</h2>
            {badge}
          </div>
          {subtitle && <p className="type-body-sm text-fg-secondary">{subtitle}</p>}
        </div>
        {aside}
      </div>
      {text && <div className="type-body mt-4 border-l-2 border-accent pl-4 text-fg">{text}</div>}
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}
