import { ReceiptText } from 'lucide-react';
import { useParams } from 'react-router';
import { OrderDetailView } from '../../features/orders/OrderDetailView';
import { OrderFilterChips, OrderList, useOrderFilter } from '../../features/orders/OrderList';
import { cn } from '../../lib/cn';

/**
 * Orders. Phone: list (Figma 27:2268), then the order full screen (27:2272).
 * Desktop: list table with the order panel on the right (Figma "Venddly Web · Orders", 27:1616).
 */
export function OrdersPage() {
  const { orderId } = useParams();
  const filter = useOrderFilter();
  const backTo = `/app/orders${filter.qs}`;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:gap-6">
      <header className={cn('flex flex-col gap-1', orderId && 'hidden lg:flex')}>
        <h1 className="type-display">Orders</h1>
        <p className="type-body-sm text-fg-secondary">
          <span className="lg:hidden">Keep track of payments and fulfilment.</span>
          <span className="hidden lg:inline">Track payment and delivery without leaving your workspace.</span>
        </p>
      </header>

      {/* Phone */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:hidden">
        {orderId ? (
          <OrderDetailView id={orderId} backTo={backTo} />
        ) : (
          <>
            <OrderFilterChips />
            <OrderList layout="phone" />
          </>
        )}
      </div>

      {/* Desktop */}
      <div className="hidden items-start gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4" aria-label="Orders">
          <OrderFilterChips />
          <OrderList layout="table" />
        </section>
        <aside className="sticky top-24 flex flex-col rounded-lg border border-line bg-surface p-5" aria-label="Order">
          {orderId ? (
            <OrderDetailView id={orderId} backTo={backTo} />
          ) : (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <ReceiptText className="size-8 text-fg-secondary" strokeWidth={1.5} aria-hidden />
              <p className="type-label">Choose an order</p>
              <p className="type-body-sm text-fg-secondary">Pick an order to see payment and delivery.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
