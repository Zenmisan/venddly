import { type ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

// Figma Design System > Button (node 2:10): Primary, Secondary, Ghost, Danger.
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-fg-inverse hover:brightness-110 active:brightness-95',
  secondary: 'border border-line bg-surface text-fg hover:bg-subtle',
  ghost: 'text-accent hover:bg-accent-subtle',
  danger: 'bg-danger text-fg-inverse hover:brightness-110',
};

// md is the Figma size: 24 px x 12 px padding, 48 px tall (above the 44 px tap minimum).
const sizes: Record<ButtonSize, string> = {
  md: 'min-h-12 px-6 py-3 type-button',
  sm: 'min-h-9 px-3 py-1.5 type-label',
};

/** Button look for things that are not <button>, such as router links. */
export function buttonClass({ variant = 'primary', size = 'md' }: { variant?: ButtonVariant; size?: ButtonSize } = {}): string {
  return cn('inline-flex items-center justify-center gap-2 rounded-md transition', variants[variant], sizes[size]);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        buttonClass({ variant, size }),
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      {loading && (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </button>
  );
});
