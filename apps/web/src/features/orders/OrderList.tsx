import { formatNairaFromKobo } from '@venddly/shared';
import { ReceiptText } from 'lucide-react';
import { Fragment } from 'react';
import { Link, NavLink, useSearchParams } from 'react-router';
import type { OrderRow } from '../../api/orders';
import { ChevronRightIcon } from '../../components/icons/TabIcons';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClass } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/cn';
import { ORDER_FILTERS, orderBadge } from './ordersModel';
import { useOrderList } from './useOrders';

const name = (o: OrderRow) => o.customer.name ?? 'Customer';

export function useOrderFilter() {
  const [params, setParams] = useSearchParams();
  const id = params.get('filter') ?? 'all';
  return { id, set: (f: string) => setParams(f === 'all' ? {} : { filter: f }, { replace: true }), qs: id === 'all' ? '' : `?filter=${id}` };
}

export function OrderFilterChips() {
  const filter = useOrderFilter();
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders">
      {ORDER_FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-pressed={f.id === filter.id}
          onClick={() => filter.set(f.id)}
          className={cn('type-caption rounded-full px-2 py-1', f.id === filter.id ? 'bg-accent-subtle text-accent' : 'bg-subtle text-fg-secondary')}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

/** Figma "Venddly Mobile · Orders" (27:2268) and "Venddly Web · Orders" (27:1616) list. */
export function OrderList({ layout }: { layout: 'phone' | 'table' }) {
  const filter = useOrderFilter();
  const { data, isPending, isError, refetch } = useOrderList(filter.id);
  const rows = data?.items ?? [];

  if (isPending) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4" aria-busy aria-label="Loading orders">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    );
  }
  if (isError) return <CouldNotLoad onRetry={() => void refetch()} />;
  if (rows.length === 0 && filter.id === 'all') return <NoOrders />;
  if (rows.length === 0) return <p className="type-body-sm px-1 text-fg-secondary">No orders here right now.</p>;

  if (layout === 'table') {
    return (
      <div className="flex flex-col">
        <div className="type-caption grid grid-cols-[1fr_110px_150px] gap-3 border-b border-line px-2 pb-3 uppercase text-fg-secondary">
          <span>Order</span>
          <span>Total</span>
          <span>Payment / delivery</span>
        </div>
        {rows.map((o) => {
          const b = orderBadge(o.status);
          return (
            <NavLink
              key={o.id}
              to={`/app/orders/${o.id}${filter.qs}`}
              className={({ isActive }) =>
                cn('my-1 grid grid-cols-[1fr_110px_150px] items-center gap-3 rounded-md px-2 py-4 hover:bg-subtle', isActive && 'bg-accent-subtle hover:bg-accent-subtle')
              }
            >
              <span className="flex min-w-0 flex-col gap-1">
                <span className="type-label">#{o.orderNumber}</span>
                <span className="type-caption truncate text-fg-secondary">{name(o)}</span>
              </span>
              <span className="type-body-sm">{formatNairaFromKobo(o.totalKobo)}</span>
              <span>
                <Badge tone={b.tone}>{b.label}</Badge>
              </span>
            </NavLink>
          );
        })}
      </div>
    );
  }

  return (
    <ul className="flex flex-col rounded-lg border border-line bg-surface p-4">
      {rows.map((o, i) => {
        const b = orderBadge(o.status);
        return (
          <Fragment key={o.id}>
            {i > 0 && <li aria-hidden className="my-1 h-px bg-line" />}
            <li>
              <Link to={`/app/orders/${o.id}${filter.qs}`} className={cn('flex items-center gap-2 rounded-md px-2 py-2', o.status === 'PENDING_APPROVAL' && 'bg-warning-subtle')}>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="type-label truncate">
                    #{o.orderNumber} · {name(o)}
                  </span>
                  <span className="type-body-sm text-fg-secondary">{formatNairaFromKobo(o.totalKobo)}</span>
                </span>
                <Badge tone={b.tone}>{b.label}</Badge>
                <ChevronRightIcon className="shrink-0 text-fg-secondary" aria-hidden />
              </Link>
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}

/** Figma "Orders · No orders" (29:1826). */
function NoOrders() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-line bg-surface p-6">
      <div className="flex items-center gap-2">
        <span className="flex size-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <ReceiptText className="size-5" strokeWidth={1.5} aria-hidden />
        </span>
        <Badge tone="accent">WhatsApp orders</Badge>
      </div>
      <p className="type-title">No orders yet</p>
      <p className="type-body-sm text-fg-secondary">Orders from your WhatsApp chats show up here.</p>
      <Link to="/app/inbox" className={buttonClass()}>
        Open Inbox
      </Link>
    </div>
  );
}

/** Figma "Orders · Could not load" (29:1948). Offline (29:1887) uses the same card; the browser keeps the last list. */
function CouldNotLoad({ onRetry }: { onRetry: () => void }) {
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-line bg-surface p-6">
      <p className="type-title">{offline ? 'You are offline' : 'Could not load orders'}</p>
      <p className="type-body-sm text-fg-secondary">
        {offline ? 'Connect to the internet to see your latest orders.' : 'Something went wrong on our side. Your orders are safe.'}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
