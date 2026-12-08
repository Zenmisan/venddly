import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '../../lib/cn';
import { type Tone, TONES } from '../ui/StatCard';
import { meterPercents } from './chartModel';

export interface Meter {
  label: string;
  value: number;
  tone?: Tone;
  /** Shown instead of the raw count, e.g. "62%". */
  display?: string;
  to?: string;
}

/**
 * Horizontal bars in VendorMind's conversion-funnel style. Used for the real funnel (with `total`)
 * and for the "Needs you" breakdown (scaled to the largest item).
 */
export function MeterList({ items, total, className }: { items: Meter[]; total?: number; className?: string }) {
  const pct = meterPercents(items.map((m) => m.value), total);
  return (
    <ul className={cn('flex flex-col gap-1', className)}>
      {items.map((m, i) => {
        const row = (
          <>
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate text-[0.75rem] text-[var(--text-2)]">{m.label}</span>
              <span className="mono shrink-0 text-[0.75rem] font-bold" style={{ color: m.value > 0 ? TONES[m.tone ?? 'accent'].color : 'var(--text-3)' }}>
                {m.display ?? m.value}
              </span>
              {m.to && <ChevronRight className="-mr-1 size-4 shrink-0 text-[var(--text-3)]" strokeWidth={1.5} aria-hidden />}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border-subtle)]">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct[i]}%`, background: TONES[m.tone ?? 'accent'].color }} />
            </div>
          </>
        );
        return (
          <li key={m.label}>
            {m.to ? (
              <Link to={m.to} className="-mx-2 flex min-h-11 flex-col justify-center gap-1.5 rounded-sm px-2 py-1.5 hover:bg-[var(--surface-raised)]">
                {row}
              </Link>
            ) : (
              <div className="flex flex-col gap-1.5 py-1.5">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
