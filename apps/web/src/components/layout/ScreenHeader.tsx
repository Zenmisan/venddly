import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Sub-screen header: back bar on phone (Figma "← Plan and credits"), page title on both. */
export function ScreenHeader({ back, backLabel, title, subtitle, eyebrow, action }: { back: string; backLabel: string; title: ReactNode; subtitle?: ReactNode; eyebrow?: string; action?: ReactNode }) {
  return (
    <>
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
        <Link to={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">{backLabel}</p>
      </header>
      <div className="flex items-start justify-between gap-3 px-4 pt-4 lg:px-0 lg:pt-0">
        <div className="flex flex-col gap-1">
          <Link to={back} className="type-caption hidden text-fg-secondary hover:text-accent lg:block">
            ← {backLabel}
          </Link>
          {eyebrow && <p className="type-caption uppercase text-accent">{eyebrow}</p>}
          <h1 className="type-display">{title}</h1>
          {subtitle && <p className="type-body-sm text-fg-secondary">{subtitle}</p>}
        </div>
        {action}
      </div>
    </>
  );
}

/** Sticky phone footer that sits inline on desktop. */
export function ScreenFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:mt-0 lg:flex-row lg:border-0 lg:bg-transparent lg:px-0 lg:pt-2">
      {children}
    </footer>
  );
}
