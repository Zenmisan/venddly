import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: ReactNode;
}

/** VendorMind .empty-state: 56 px icon tile, bold line, muted line. */
export function EmptyState({ icon: Icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={24} color="var(--text-3)" strokeWidth={1.75} aria-hidden />
      </div>
      <p className="m-0 text-[0.9rem] font-extrabold text-[var(--text-2)]">{title}</p>
      {body && <p className="mt-1 mb-0 max-w-sm text-[0.8rem] text-[var(--text-3)]">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
