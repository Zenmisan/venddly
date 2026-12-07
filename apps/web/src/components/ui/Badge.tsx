import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

// Figma Design System > Badge (node 2:39).
const tones: Record<BadgeTone, string> = {
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  neutral: 'bg-subtle text-fg-secondary',
  accent: 'bg-accent-subtle text-accent',
};

/** Status badges from the UI/UX Plan component inventory. */
export const STATUS_BADGES = {
  paid: { tone: 'success', label: 'Paid' },
  pending: { tone: 'warning', label: 'Pending' },
  handoff: { tone: 'danger', label: 'Needs you' },
  aiLive: { tone: 'accent', label: 'AI live' },
  aiPaused: { tone: 'warning', label: 'AI paused' },
  lowStock: { tone: 'warning', label: 'Low stock' },
  outOfStock: { tone: 'danger', label: 'Out of stock' },
} as const satisfies Record<string, { tone: BadgeTone; label: string }>;

export function Badge({ tone = 'neutral', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-1 type-caption', tones[tone], className)}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: keyof typeof STATUS_BADGES }) {
  const b = STATUS_BADGES[status];
  return <Badge tone={b.tone}>{b.label}</Badge>;
}
