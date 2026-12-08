import { ChevronDown } from 'lucide-react';
import { forwardRef, type ReactNode, type SelectHTMLAttributes, useId } from 'react';
import { cn } from '../../lib/cn';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: ReactNode;
  error?: string;
}

/** Native select with VendorMind's .input look, so it works well on phones. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, id, className, children, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const noteId = `${selectId}-note`;
  const note = error ?? hint;
  return (
    <div className={cn('field-label', className)}>
      <label htmlFor={selectId}>{label}</label>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className="input appearance-none pr-10"
          {...rest}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" strokeWidth={2} aria-hidden />
      </div>
      {note && (
        <p id={noteId} className={cn('m-0 text-[0.72rem] font-medium', error ? 'text-[#ef4444]' : 'text-[var(--text-3)]')}>
          {note}
        </p>
      )}
    </div>
  );
});
