import { CircleAlert, TriangleAlert, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type BannerTone = 'danger' | 'warning' | 'info';

const styles: Record<BannerTone, string> = {
  danger: 'border-transparent bg-danger-subtle text-fg',
  warning: 'border-transparent bg-warning-subtle text-fg',
  info: 'border-line bg-subtle text-fg',
};

const icons = { danger: CircleAlert, warning: TriangleAlert, info: Info };
const iconColor = { danger: 'text-danger', warning: 'text-warning', info: 'text-fg-secondary' };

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
      className={cn('flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3', styles[tone], className)}
    >
      <Icon className={cn('size-5 shrink-0', iconColor[tone])} strokeWidth={1.5} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="type-label">{title}</p>
        {body && <p className="type-body-sm text-fg-secondary">{body}</p>}
      </div>
      {action}
    </div>
  );
}
