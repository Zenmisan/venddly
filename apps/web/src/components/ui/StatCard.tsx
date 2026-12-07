import { cn } from '../../lib/cn';

/** Figma Design System > Stat card (node 2:148): caption label over a DM Sans title value. */
export function StatCard({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1 rounded-lg border border-line bg-surface p-4', className)}>
      <p className="type-caption text-fg-secondary">{label}</p>
      <p className="type-title truncate text-fg">{value}</p>
    </div>
  );
}
