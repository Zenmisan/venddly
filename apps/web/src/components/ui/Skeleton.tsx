import { cn } from '../../lib/cn';

/** VendorMind shimmer skeleton (dark colours come from the html.dark .app-shell override). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton', className)} />;
}
