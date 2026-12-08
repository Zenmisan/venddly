import { CircleAlert, TriangleAlert, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type BannerTone = 'danger' | 'warning' | 'info';

// VendorMind alert rows: tinted background, matching border, coloured icon.
const styles: Record<BannerTone, string> = {
  danger: 'border-[var(--border-danger)] bg-[var(--bg-danger)]',
  warning: 'border-[var(--border-warning)] bg-[var(--bg-warning)]',
  info: 'border-[var(--border-accent)] bg-[var(--bg-accent)]',
};

const icons = { danger: CircleAlert, warning: TriangleAlert, info: Info };
const iconColor = { danger: 'text-[var(--text-danger)]', warning: 'text-[var(--text-warning)]', info: 'text-[var(--text-accent)]' };

export interface BannerProps {
  tone: BannerTone;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}

export function Banner({ tone, title, body, action, className }: BannerProps) {
  const Icon = icons[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex flex-wrap items-center gap-3 rounded-[var(--radius)] border px-4 py-3 text-[var(--text)]', styles[tone], className)}
    >
      <Icon className={cn('size-5 shrink-0', iconColor[tone])} strokeWidth={1.5} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[0.85rem] font-bold">{title}</p>
        {body && <p className="m-0 text-[0.78rem] text-[var(--text-2)]">{body}</p>}
      </div>
      {action}
    </div>
  );
}
