import { cn } from '../../lib/cn';
import { barPercents, isAllZero } from './chartModel';

export interface Bar {
  /** Short axis label, e.g. "Mon". */
  label: string;
  value: number;
  /** Full label for screen readers and the tooltip, e.g. "Monday 7 Dec". */
  longLabel?: string;
  highlight?: boolean;
}

/**
 * VendorMind's weekly bars, real data only. When every value is zero the bars are drawn as empty
 * outlines and `emptyText` shows on top, so the slot reads as "waiting", never as fake data.
 * A hidden table gives screen readers the exact numbers.
 */
export function BarChart({
  bars,
  formatValue,
  caption,
  emptyText,
  height = 140,
  className,
}: {
  bars: Bar[];
  formatValue: (value: number) => string;
  /** Names the chart for screen readers, e.g. "Sales per day, last 7 days". */
  caption: string;
  emptyText?: string;
  height?: number;
  className?: string;
}) {
  const empty = isAllZero(bars.map((b) => b.value));
  const pct = barPercents(bars.map((b) => b.value));

  return (
    <figure className={cn('relative flex flex-col gap-2', className)}>
      <div className="flex items-end gap-2" style={{ height }} aria-hidden>
        {bars.map((b, i) => (
          <div key={b.label + i} className="group/bar relative flex h-full min-w-0 flex-1 flex-col justify-end">
            {empty ? (
              <div className="w-full rounded-t-sm border border-dashed border-line" style={{ height: `${30 + ((i * 37) % 50)}%` }} />
            ) : (
              <>
                <div
                  className={cn(
                    'w-full rounded-t-sm transition-[height] duration-500',
                    b.highlight ? 'bg-accent shadow-accent' : 'bg-accent/35 group-hover/bar:bg-accent/60',
                    pct[i] === 0 && 'h-px bg-line',
                  )}
                  style={pct[i] ? { height: `${pct[i]}%` } : undefined}
                />
                {b.value > 0 && (
                  <span className="num type-caption pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-sm border border-line bg-subtle px-1.5 py-0.5 text-fg shadow-sm group-hover/bar:block">
                    {formatValue(b.value)}
                  </span>
                )}
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2" aria-hidden>
        {bars.map((b, i) => (
          <span key={b.label + i} className={cn('type-caption flex-1 text-center', b.highlight ? 'font-semibold text-fg' : 'text-fg-tertiary')}>
            {b.label}
          </span>
        ))}
      </div>
      {empty && emptyText && (
        <p className="type-label absolute inset-x-0 top-[38%] -translate-y-1/2 text-center text-fg-secondary">{emptyText}</p>
      )}
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {bars.map((b, i) => (
            <tr key={b.label + i}>
              <th scope="row">{b.longLabel ?? b.label}</th>
              <td>{formatValue(b.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
