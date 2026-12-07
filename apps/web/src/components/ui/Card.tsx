import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

/** Surface card: white (or dark surface), 1 px border, 16 px radius and padding, as in the Figma screens. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-lg border border-line bg-surface p-4', className)} {...rest} />;
}

/** Card heading, Figma Text/Subtitle. */
export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('type-subtitle text-fg', className)} {...rest} />;
}
