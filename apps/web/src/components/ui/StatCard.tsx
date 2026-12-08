import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '../../lib/cn';

export type Tone = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'violet' | 'teal' | 'neutral';

/** VendorMind's per-metric colours (Dashboard.tsx stats): icon colour and its 10% tint. */
export const TONES: Record<Tone, { color: string; bg: string }> = {
  accent: { color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
  success: { color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
  warning: { color: '#d97706', bg: 'rgba(245,158,11,0.1)' },
  danger: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  info: { color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
  violet: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
  teal: { color: '#14b8a6', bg: 'rgba(20,184,166,0.1)' },
  neutral: { color: 'var(--text-3)', bg: 'var(--border-subtle)' },
};

export interface StatCardProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: Tone;
  /** VendorMind's .stat-card-sub line, e.g. "7 paid orders". */
  sub?: ReactNode;
  /** Optional chip after the value, e.g. a change against yesterday. */
  trend?: ReactNode;
  /** Makes the whole tile a link. */
  to?: string;
  className?: string;
}

/** VendorMind .stat-card: tinted icon tile, mono value, label, sub line; gradient hairline on hover. */
export function StatCard({ label, value, icon: Icon, tone = 'accent', sub, trend, to, className }: StatCardProps) {
  const t = TONES[tone];
  const body = (
    <>
      {Icon && (
        <div className="stat-card-icon" style={{ background: t.bg }}>
          <Icon size={18} color={t.color} aria-hidden />
        </div>
      )}
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
        <div className="stat-card-value mono min-w-0 truncate">{value}</div>
        {trend}
      </div>
      <div className="stat-card-label truncate">{label}</div>
      {sub && <div className="stat-card-sub truncate">{sub}</div>}
    </>
  );
  return to ? (
    <Link to={to} className={cn('stat-card block text-inherit no-underline', className)}>
      {body}
    </Link>
  ) : (
    <div className={cn('stat-card', className)}>{body}</div>
  );
}

/** Up or down chip for a change in percent. `null` renders nothing (no data, no chip). */
export function TrendChip({ pct, label }: { pct: number | null | undefined; label?: string }) {
  if (pct == null || !Number.isFinite(pct)) return null;
  const up = pct >= 0;
  return (
    <span
      className="badge mono"
      style={up ? { background: 'var(--bg-success)', color: 'var(--text-success)' } : { background: 'var(--bg-danger)', color: 'var(--text-danger)' }}
      aria-label={label ?? `${up ? 'Up' : 'Down'} ${Math.abs(Math.round(pct))} percent`}
    >
      {up ? '+' : '-'}
      {Math.abs(Math.round(pct))}%
    </span>
  );
}
