import { type InputHTMLAttributes, type ReactNode, forwardRef, useId } from 'react';
import { cn } from '../../lib/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  error?: string;
}

/** Tick box with a 44 px tap row; the label can hold links. Error text uses the danger token. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, error, className, id, ...rest }, ref) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex min-h-11 items-start gap-3 py-1">
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'mt-0.5 size-5 shrink-0 cursor-pointer rounded accent-[var(--vd-accent-default)]',
            error && 'outline-2 outline-danger',
          )}
          {...rest}
        />
        <label htmlFor={inputId} className="type-body-sm cursor-pointer text-fg">
          {label}
        </label>
      </div>
      {error && (
        <p id={errorId} className="type-caption pl-8 text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
