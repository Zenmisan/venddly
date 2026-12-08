import { formatNairaFromKobo } from '@venddly/shared';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { isAfterPayout } from '../../features/orders/ordersModel';
import { ACTION_ERROR, useOrder, useOrderActions } from '../../features/orders/useOrders';

/** Figma "Refund order" (31:1863) and "Refund after payout" (31:1900, web 31:2657). */
export function RefundPage() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const { data } = useOrder(orderId);
  const actions = useOrderActions(orderId);
  const [amount, setAmount] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);
  const [errors, setErrors] = useState<{ amount?: string; reason?: string; form?: string }>({});
  const back = `/app/orders/${orderId}`;

  if (!data) return <div className="mx-auto w-full max-w-[640px] p-4 lg:p-0" aria-busy />;
  const o = data.order;
  const amountText = amount ?? String(o.totalKobo / 100);
  const amountKobo = Math.round(Number(amountText.replace(/[,\s₦]/g, '')) * 100);
  const afterPayout = isAfterPayout(o.paidAt);

  const submit = async () => {
    const next: typeof errors = {};
    if (!Number.isFinite(amountKobo) || amountKobo <= 0) next.amount = 'Enter an amount above ₦0.';
    else if (amountKobo > o.totalKobo) next.amount = `You can refund up to ${formatNairaFromKobo(o.totalKobo)}.`;
    if (!reason.trim()) next.reason = 'Add a short reason. The customer sees it.';
    setErrors(next);
    if (next.amount || next.reason) return;
    try {
      await actions.refund.mutateAsync({ ...(amountKobo === o.totalKobo ? {} : { amountKobo }), reason: reason.trim(), restockItems: restock });
      navigate(back, { replace: true });
    } catch {
      setErrors({ form: ACTION_ERROR });
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:border-0 lg:bg-transparent lg:px-0">
        <Link to={back} aria-label="Back to order" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">Order #{o.orderNumber}</p>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-0">
        <h1 className="type-display">{afterPayout ? 'Refund after payout' : 'Refund customer'}</h1>
        {errors.form && <Banner tone="danger" title={errors.form} />}
        {afterPayout && (
          <div className="flex flex-col gap-1 rounded-lg bg-danger-subtle p-4">
            <p className="type-caption uppercase text-danger">Already paid out</p>
            <p className="type-body-sm text-fg-secondary">Amount you'll owe after refund</p>
            <p className="type-display">{formatNairaFromKobo(Number.isFinite(amountKobo) ? Math.min(amountKobo, o.totalKobo) : 0)}</p>
            <p className="type-body-sm text-fg-secondary">Order #{o.orderNumber} was already paid out to you.</p>
          </div>
        )}
        <Card className="flex flex-col gap-3">
          <h2 className="type-subtitle">Refund details</h2>
          <Input label="Amount (₦)" inputMode="decimal" value={amountText} error={errors.amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label="Reason" placeholder="Customer changed mind" value={reason} error={errors.reason} onChange={(e) => setReason(e.target.value)} />
          <Checkbox label="Put the items back in stock" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
        </Card>
        <Card className="flex flex-col gap-2">
          <h2 className="type-subtitle">{afterPayout ? 'How Venddly recovers it' : 'How refunds work'}</h2>
          <p className="type-body-sm text-fg-secondary">
            {afterPayout
              ? 'From your next payouts, then part of future payouts if needed. You can also pay it back yourself.'
              : 'The refund goes back through Paystack. Paystack fees may not be returned.'}
          </p>
        </Card>
      </div>
      <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:flex-row-reverse lg:justify-start lg:border-0 lg:bg-transparent lg:px-0">
        <Button variant="danger" className="w-full lg:w-auto lg:min-w-40" loading={actions.refund.isPending} onClick={() => void submit()}>
          Refund customer
        </Button>
        <Link to={back} className="type-button flex min-h-12 items-center justify-center px-6 text-accent">
          Cancel
        </Link>
      </footer>
    </div>
  );
}
