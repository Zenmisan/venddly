import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg bg-subtle text-fg-secondary">
        <Icon className="size-6" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="text-base font-semibold">{title}</p>
      {body && <p className="max-w-sm text-sm text-fg-secondary">{body}</p>}
      {action}
    </div>
  );
}
