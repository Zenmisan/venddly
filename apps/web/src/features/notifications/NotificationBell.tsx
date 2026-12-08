import { Bell } from 'lucide-react';
import { Link } from 'react-router';
import { useNotifications } from './useNotifications';

export function NotificationBell() {
  const { data } = useNotifications();
  const unread = data?.unreadCount ?? 0;
  return (
    <Link
      to="/app/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full text-fg-secondary hover:bg-subtle hover:text-fg"
    >
      <Bell className="size-5" strokeWidth={1.5} aria-hidden />
      {unread > 0 && (
        <span className="type-caption absolute right-1 top-1 flex min-w-5 items-center justify-center rounded-full bg-danger px-1 leading-5 text-fg-inverse">{unread > 9 ? '9+' : unread}</span>
      )}
    </Link>
  );
}
