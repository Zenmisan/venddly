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

/** VendorMind field: .field-label over a .input (brand border + 3 px glow on focus). */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leading, id, className, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = `${inputId}-note`;
  const note = error ?? hint;
  const field = (
    <input
      ref={ref}
      id={inputId}
      aria-invalid={error ? true : undefined}
      aria-describedby={note ? noteId : undefined}
      className={leading ? undefined : 'input'}
      {...rest}
    />
  );
  return (
    <div className={cn('field-label', className)}>
      <label htmlFor={inputId}>{label}</label>
      {leading ? (
        <div className="input input-wrap">
          <span className="text-[var(--text-3)]">{leading}</span>
          {field}
        </div>
      ) : (
        field
      )}
      {note && (
        <p id={noteId} className={cn('m-0 text-[0.72rem] font-medium', error ? 'text-[#ef4444]' : 'text-[var(--text-3)]')}>
          {note}
        </p>
      )}
    </div>
  );
});
