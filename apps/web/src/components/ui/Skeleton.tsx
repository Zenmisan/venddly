import { cn } from '../../lib/cn';

/** Non-blocking loading placeholder (UI/UX Plan: skeletons, never spinners that block). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-subtle', className)} />;
}
