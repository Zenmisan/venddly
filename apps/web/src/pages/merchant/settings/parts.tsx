import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRightIcon } from '../../../components/icons/TabIcons';
import { Card } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';
import { cn } from '../../../lib/cn';

export function Section({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('flex flex-col', className)}>
      {title && <h2 className="type-subtitle pb-2 lg:type-title">{title}</h2>}
      {children}
    </Card>
  );
}

/** "Name / hint ... Open" rows from Figma Store settings. */
export function OpenRow({ to, label, hint, action = 'Open' }: { to: string; label: string; hint?: string; action?: string }) {
  return (
    <Link to={to} className="flex min-h-14 items-center gap-3 border-t border-line py-2 first:border-0">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-label">{label}</span>
        {hint && <span className="type-body-sm text-fg-secondary">{hint}</span>}
      </span>
      <span className="type-label text-accent">{action}</span>
    </Link>
  );
}

/** "Name / value  >" rows from Figma AI settings. */
export function ChevronRow({ to, label, value }: { to: string; label: string; value?: string }) {
  return (
    <Link to={to} className="flex min-h-14 items-center gap-3 border-t border-line px-4 py-2 first:border-0">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-label">{label}</span>
        {value && <span className="type-body-sm truncate text-fg-secondary">{value}</span>}
      </span>
      <ChevronRightIcon className="text-fg-secondary" aria-hidden />
    </Link>
  );
}

export const Loading = () => (
  <div className="flex flex-col gap-3 px-4 lg:px-0" aria-busy>
    <Skeleton className="h-24" />
    <Skeleton className="h-40" />
  </div>
);

export function NotAvailable({ what }: { what: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <p className="type-subtitle">Not available yet</p>
      <p className="type-body-sm text-fg-secondary">{what} is coming soon. Nothing you need to do now.</p>
    </Card>
  );
}

export const Saved = ({ show }: { show: boolean }) =>
  show ? (
    <p className="type-body-sm rounded-lg bg-success-subtle p-3" role="status">
      Saved.
    </p>
  ) : null;
