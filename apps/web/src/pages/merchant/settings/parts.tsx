import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRightIcon } from '../../../components/icons/TabIcons';
import { Card } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';
import { cn } from '../../../lib/cn';

export function Section({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('flex flex-col', className)}>
      {title && <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.6rem', fontFamily: 'var(--font-display)' }}>{title}</h2>}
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
      <span className="type-label text-link">{action}</span>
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
  <div className="flex flex-col gap-3" aria-busy>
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
    <p role="status" style={{ margin: 0, padding: '0.7rem 1rem', borderRadius: 10, fontSize: '0.85rem', fontWeight: 700, color: '#16a34a', background: 'rgba(22,163,74,0.1)', border: '1px solid rgba(22,163,74,0.25)' }}>
      Saved.
    </p>
  ) : null;
