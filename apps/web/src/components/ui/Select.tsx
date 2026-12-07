import { ChevronDown } from 'lucide-react';
import { forwardRef, type ReactNode, type SelectHTMLAttributes, useId } from 'react';
import { cn } from '../../lib/cn';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: ReactNode;
  error?: string;
}

/** Native select styled like Input (Figma Design System > Input), so it works well on phones. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, id, className, children, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const noteId = `${selectId}-note`;
  const note = error ?? hint;
  return (
    <div className={cn('flex w-full flex-col gap-1', className)}>
      <label htmlFor={selectId} className="type-label text-fg">
        {label}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className={cn(
            'type-body h-12 w-full appearance-none rounded-md border bg-surface pl-4 pr-10 text-fg outline-none',
            error ? 'border-2 border-danger' : 'border-line focus:border-2 focus:border-accent',
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-fg-secondary" strokeWidth={1.5} aria-hidden />
      </div>
      {note && (
        <p id={noteId} className={cn('type-caption', error ? 'text-danger' : 'text-fg-secondary')}>
          {note}
        </p>
      )}
    </div>
  );
});
