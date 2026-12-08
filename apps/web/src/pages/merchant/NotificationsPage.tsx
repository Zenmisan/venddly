import { AlertTriangle, Bell, CreditCard, MessageCircle, Package, ShoppingBag, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { STATE_ICONS, StateScreen } from '../../components/states/StateScreen';
import { groupByDay, notificationLink } from '../../features/notifications/notificationModel';
import { useNotifications, useReadAll } from '../../features/notifications/useNotifications';
import { cn } from '../../lib/cn';
import { Body, Page } from './money/PlanSubPages';

const ICON: Record<string, typeof Bell> = {
  HANDOFF: MessageCircle,
  REFUND_REQUEST: MessageCircle,
  NEW_ORDER: ShoppingBag,
  ORDER_PAID: ShoppingBag,
  ORDER_APPROVAL: ShoppingBag,
  DISPUTE: AlertTriangle,
  LOW_STOCK: Package,
  CREDIT_EXPIRY: CreditCard,
  SUBSCRIPTION_RENEWAL: CreditCard,
  WHATSAPP_DISCONNECTED: WifiOff,
};

const time = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 24 * 60) return `${Math.round(mins / 60)} h ago`;
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
};

/** Notification center (no Figma frame): GET /notifications, POST /notifications/read-all. */
export function NotificationCenterPage() {
  const { data, isPending, isError, refetch } = useNotifications();
  const readAll = useReadAll();
  const unread = data?.unreadCount ?? 0;
  return (
    <Page>
      <ScreenHeader
        back="/app"
        backLabel="Notifications"
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'You are all caught up.'}
        action={
          unread > 0 ? (
            <Button variant="ghost" size="sm" loading={readAll.isPending} onClick={() => readAll.mutate()}>
              Mark all read
            </Button>
          ) : undefined
        }
      />
      <Body>
        {isPending ? (
          <Skeleton className="h-64" />
        ) : isError ? (
          <StateScreen icon={STATE_ICONS.error} title="Something went wrong" body="We could not load your notifications." action={<Button onClick={() => void refetch()}>Try again</Button>} />
        ) : !data.items.length ? (
          <StateScreen icon={Bell} title="No notifications yet" body="New orders, chats that need you, and stock and credit warnings show up here." />
        ) : (
          <div className="flex flex-col gap-4 lg:max-w-2xl">
            {groupByDay(data.items).map((g) => (
              <section key={g.label} className="flex flex-col gap-2">
                <h2 className="type-caption uppercase text-fg-secondary">{g.label}</h2>
                <Card className="flex flex-col p-0">
                  {g.items.map((n, i) => {
                    const Icon = ICON[n.type] ?? Bell;
                    const to = notificationLink(n.type, n.dataJson);
                    const inner = (
                      <>
                        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', n.readAt ? 'bg-subtle text-fg-secondary' : 'bg-accent-subtle text-link')}>
                          <Icon className="size-5" strokeWidth={1.5} aria-hidden />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className={cn('type-label', !n.readAt && 'text-fg')}>{n.title}</span>
                          <span className="type-body-sm text-fg-secondary">{n.body}</span>
                          <span className="type-caption text-fg-secondary">{time(n.createdAt)}</span>
                        </span>
                        {!n.readAt && <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                      </>
                    );
                    const cls = cn('flex items-start gap-3 px-4 py-3', i > 0 && 'border-t border-line', to && 'hover:bg-subtle');
                    return to ? (
                      <Link key={n.id} to={to} className={cls}>
                        {inner}
                      </Link>
                    ) : (
                      <div key={n.id} className={cls}>
                        {inner}
                      </div>
                    );
                  })}
                </Card>
              </section>
            ))}
          </div>
        )}
      </Body>
    </Page>
  );
}
