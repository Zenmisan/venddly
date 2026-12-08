import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/**
 * VendorMind page header: optional status row above a display title, a quiet sub line
 * (e.g. "Updated 10:55"), and page actions on the right (they wrap under on phones).
 */
export function PageHeader({
  title,
  status,
  sub,
  actions,
  className,
}: {
  title: string;
  /** Status badges above the title, e.g. WhatsApp connected. */
  status?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-3', className)}>
      <div className="flex min-w-0 flex-col gap-2">
        {status && <div className="flex flex-wrap items-center gap-2">{status}</div>}
        <h1 className="type-display min-w-0 text-fg [overflow-wrap:anywhere]">{title}</h1>
        {sub && <p className="type-body-sm text-fg-tertiary">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
