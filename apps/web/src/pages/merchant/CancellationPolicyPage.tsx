import type { CancellationFeeCategory } from '@venddly/shared';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { FEE_OPTIONS, type PolicyInput, policySummary } from '../../features/catalog/catalogModel';
import { useCatalogActions, useProduct } from '../../features/catalog/useCatalog';
import { cn } from '../../lib/cn';

const pct = (s: string) => (s.trim() === '' ? undefined : Number(s));

/**
 * Cancellation policy per product: Figma 31:2176 (web 31:3136). Options and rules from the
 * Legal Pack, Part 2 section 14. The fee cap ([X]%) is still blank in the pack.
 */
export function CancellationPolicyPage() {
  const { productId = '' } = useParams();
  const { product, isPending } = useProduct(productId);
  if (isPending) return <div aria-busy />;
  if (!product) return <p className="type-body-sm p-4">This product was not found.</p>;
  return <PolicyForm id={product.id} name={product.name} initial={(product.cancellationPolicy as PolicyInput | null) ?? { enabled: false }} />;
}

function PolicyForm({ id, name, initial }: { id: string; name: string; initial: PolicyInput }) {
  const navigate = useNavigate();
  const actions = useCatalogActions();
  const [category, setCategory] = useState<'NONE' | CancellationFeeCategory>(initial.enabled && initial.category ? initial.category : 'NONE');
  const [deposit, setDeposit] = useState(initial.depositPercent?.toString() ?? '');
  const [fee, setFee] = useState(initial.feePercent?.toString() ?? '');
  const [hours, setHours] = useState(initial.freeCancelHoursBefore?.toString() ?? '48');
  const [error, setError] = useState<string>();
  const option = FEE_OPTIONS.find((o) => o.id === category)!;
  const back = `/app/catalog/${id}`;

  const policy: PolicyInput =
    category === 'NONE'
      ? { enabled: false }
      : {
          enabled: true,
          category,
          ...(pct(deposit) !== undefined ? { depositPercent: pct(deposit) } : {}),
          ...(pct(fee) !== undefined ? { feePercent: pct(fee) } : {}),
          ...(category === 'BOOKING' && hours.trim() ? { freeCancelHoursBefore: Number(hours) } : {}),
        };

  const save = async () => {
    const bad = [deposit, fee].some((v) => v.trim() !== '' && !(Number(v) >= 0 && Number(v) <= 100));
    if (bad) return setError('Percentages must be between 0 and 100.');
    if (category === 'BOOKING' && !/^\d+$/.test(hours.trim())) return setError('Enter the free cancellation period in whole hours.');
    setError(undefined);
    try {
      await actions.update.mutateAsync({ id, cancellationPolicy: { ...policy, noticeText: policySummary(policy) } });
      navigate(back, { replace: true });
    } catch {
      setError('That did not save. Try again.');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:border-0 lg:bg-transparent lg:px-0">
        <Link to={back} aria-label="Back to product" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">{name}</p>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-0">
        <h1 className="type-display">Cancellation policy</h1>
        {error && <Banner tone="danger" title={error} />}
        <Card className="flex flex-col gap-3">
          <h2 className="type-subtitle">Choose a policy</h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cancellation policy">
            {FEE_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={o.id === category}
                onClick={() => setCategory(o.id)}
                className={cn('type-caption min-h-8 rounded-full px-3', o.id === category ? 'bg-accent-subtle text-accent' : 'bg-subtle text-fg-secondary')}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="type-body-sm text-fg-secondary">{option.rule}</p>
        </Card>
        {category !== 'NONE' && (
          <Card className="flex flex-col gap-3">
            <h2 className="type-subtitle">Deposit and fee</h2>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Deposit (%)" inputMode="numeric" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="30" />
              <Input label="Fee (%)" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0" />
            </div>
            {category === 'BOOKING' && (
              <Input
                label="Free cancellation until (hours before)"
                inputMode="numeric"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                hint="Shown to the customer, for example 48 hours or more before."
              />
            )}
            <p className="type-body-sm text-fg-secondary">The fee must be fair and linked to the real time, effort or cost.</p>
          </Card>
        )}
        <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
          <p className="type-subtitle">Show this before payment</p>
          <p className="type-body-sm text-fg-secondary">
            The AI asks the customer to agree in WhatsApp. No fee applies if you cancel, miss the deadline, or send the wrong or damaged item.
          </p>
        </div>
      </div>
      <footer className="sticky bottom-0 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:px-0">
        <Button className="w-full lg:w-auto lg:min-w-40" loading={actions.update.isPending} onClick={() => void save()}>
          Save policy
        </Button>
      </footer>
    </div>
  );
}
