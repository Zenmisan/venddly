import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent' | 'info';

// VendorMind .badge pill with its status tints (--bg-* / --text-*).
const tones: Record<BadgeTone, string> = {
  success: 'bg-[var(--bg-success)] text-[var(--text-success)]',
  warning: 'bg-[var(--bg-warning)] text-[var(--text-warning)]',
  danger: 'bg-[var(--bg-danger)] text-[var(--text-danger)]',
  neutral: 'bg-[var(--surface-raised)] text-[var(--text-2)]',
  accent: 'bg-[var(--bg-accent)] text-[var(--text-accent)]',
  info: 'bg-[rgba(59,130,246,0.12)] text-[#60A5FA]',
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
  return <span className={cn('badge whitespace-nowrap [&>svg]:size-3', tones[tone], className)}>{children}</span>;
}

export function StatusBadge({ status }: { status: keyof typeof STATUS_BADGES }) {
  const b = STATUS_BADGES[status];
  return <Badge tone={b.tone}>{b.label}</Badge>;
}
