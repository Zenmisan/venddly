import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo, type OrderStatus } from '@venddly/shared';
import { PackageSearch } from 'lucide-react';
import { useParams } from 'react-router';
import { api } from '../../api';
import { getPublicOrder, queryKeys } from '../../api/endpoints';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/cn';

const TIMELINE: Array<{ status: OrderStatus; label: string }> = [
  { status: 'PAID', label: 'Paid' },
  { status: 'PROCESSING', label: 'Processing' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

/** Statuses that are not steps on the delivery timeline get a plain sentence instead. */
const OFF_TIMELINE: Partial<Record<OrderStatus, string>> = {
  PENDING_APPROVAL: 'The store is reviewing this order.',
  PENDING_PAYMENT: 'Waiting for payment.',
  CANCELED: 'This order was canceled.',
  REFUNDED: 'This order was refunded.',
  DISPUTED: 'This payment is under review by the bank.',
};

/**
 * Buyer order tracking and receipt (P0, no login). Buyers never see the Venddly brand
 * as the seller: the store is the seller, Paystack processes payment.
 */
export function TrackOrderPage() {
  const { trackingToken = '' } = useParams();
  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.publicOrder(trackingToken),
    queryFn: () => getPublicOrder(api, trackingToken),
    retry: false,
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-8">
      {isPending && (
        <>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-40" />
        </>
      )}
      {isError && (
        <EmptyState icon={PackageSearch} title="We could not find this order" body="Check the link the store sent you, or message the store on WhatsApp." />
      )}
      {data && (
        <>
          <header>
            <p className="text-sm text-fg-secondary">{data.storeName}</p>
            <h1 className="text-2xl font-bold tracking-tight">Order #{data.orderNumber}</h1>
          </header>

          {OFF_TIMELINE[data.status] && (
            <p role="status" className="rounded-lg border border-line bg-subtle px-4 py-3 font-semibold">
              {OFF_TIMELINE[data.status]}
            </p>
          )}

          <Card>
            <ol className="flex flex-col gap-3" aria-label="Order progress">
              {TIMELINE.map((step, i) => {
                const current = TIMELINE.findIndex((s) => s.status === data.status);
                const reached = current >= i;
                return (
                  <li key={step.status} className="flex items-center gap-3">
                    <span className={cn('size-3 rounded-full', reached ? 'bg-accent' : 'bg-subtle ring-1 ring-line')} aria-hidden />
                    <span className={reached ? 'font-semibold' : 'text-fg-secondary'}>{step.label}</span>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card>
            <ul className="flex flex-col gap-2">
              {data.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span>
                    {item.quantity} x {item.name}
                    {item.variantLabel && <span className="text-fg-secondary"> ({item.variantLabel})</span>}
                  </span>
                  <span>{formatNairaFromKobo(item.unitPriceKobo * item.quantity)}</span>
                </li>
              ))}
              <li className="flex justify-between text-fg-secondary">
                <span>Delivery</span>
                <span>{formatNairaFromKobo(data.deliveryFeeKobo)}</span>
              </li>
              <li className="flex justify-between border-t border-line pt-2 text-lg font-bold">
                <span>Total</span>
                <span>{formatNairaFromKobo(data.totalKobo)}</span>
              </li>
            </ul>
            {data.deliveryAddress && <p className="mt-3 text-sm text-fg-secondary">Delivering to {data.deliveryAddress}</p>}
          </Card>

          <p className="text-center text-sm text-fg-secondary">{data.soldByLabel}</p>
        </>
      )}
    </main>
  );
}
