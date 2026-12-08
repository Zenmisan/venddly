import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export type CardVariant = 'default' | 'raised' | 'flat';

// VendorMind: .card (radius 12, shadow-sm), .card-raised (radius 16, shadow-md); flat = raised surface.
const variants: Record<CardVariant, string> = {
  default: 'card',
  raised: 'card-raised',
  flat: 'rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-raised)]',
};

export function Card({ className, variant = 'default', ...rest }: HTMLAttributes<HTMLDivElement> & { variant?: CardVariant }) {
  return <div className={cn(variants[variant], 'p-5', className)} {...rest} />;
}

/** Card heading in VendorMind's style (Plus Jakarta 800, 0.95rem). */
export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('m-0 font-display text-[0.95rem] font-extrabold tracking-[-0.01em] text-[var(--text)]', className)} {...rest} />;
}
