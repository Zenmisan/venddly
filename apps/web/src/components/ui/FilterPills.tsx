import { cn } from '../../lib/cn';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  /** Optional count shown after the label. */
  count?: number;
}

/** VendorMind .filter-pills / .filter-pill (the active pill is a solid brand fill). */
export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name for the group, e.g. "Filter orders". */
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn('filter-pills', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={cn('filter-pill', o.value === value && 'active')}>
          {o.label}
          {o.count != null && <span className="mono ml-1.5 opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
