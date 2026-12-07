import { forwardRef, type InputHTMLAttributes, type ReactNode, useId } from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  /** Helper text under the field. Replaced by `error` when there is one. */
  hint?: ReactNode;
  error?: string;
  /** Content inside the field on the left, e.g. a currency sign. */
  leading?: ReactNode;
}

/**
 * Figma Design System > Input (node 2:27): Default, Focused (2 px accent border), Error (2 px danger
 * border plus danger caption). 48 px field, 16 px side padding, Text/Body value.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leading, id, className, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = `${inputId}-note`;
  const note = error ?? hint;

  return (
    <div className={cn('flex w-full flex-col gap-1', className)}>
      <label htmlFor={inputId} className="type-label text-fg">
        {label}
      </label>
      <div
        className={cn(
          'flex h-12 items-center gap-2 rounded-md border bg-surface px-4 transition-colors',
          error
            ? 'border-2 border-danger px-[15px]'
            : 'border-line focus-within:border-2 focus-within:border-accent focus-within:px-[15px]',
        )}
      >
        {leading && <span className="type-body text-fg-secondary">{leading}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className="type-body h-full min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-secondary"
          {...rest}
        />
      </div>
      {note && (
        <p id={noteId} className={cn('type-caption', error ? 'text-danger' : 'text-fg-secondary')}>
          {note}
        </p>
      )}
    </div>
  );
});
