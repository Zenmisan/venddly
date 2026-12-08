import { formatNairaFromKobo } from '@venddly/shared';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ChevronRightIcon } from '../../components/icons/TabIcons';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Switch } from '../../components/ui/Switch';
import { type PolicyInput, policySummary } from '../../features/catalog/catalogModel';
import { useCatalogActions, useProduct } from '../../features/catalog/useCatalog';
import { cn } from '../../lib/cn';

/** Product detail: Figma 29:1692 (phone), 29:2505 (web). */
export function ProductDetailPage() {
  const { productId = '' } = useParams();
  const navigate = useNavigate();
  const { product: p, isPending } = useProduct(productId);
  const actions = useCatalogActions();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string>();
  if (isPending) return <div aria-busy />;
  if (!p) {
    return (
      <div className="flex flex-col items-start gap-2 p-4 lg:p-0">
        <p className="type-label">This product was not found.</p>
        <Link to="/app/catalog" className="type-label text-accent">
          Back to catalog
        </Link>
      </div>
    );
  }

  const toggleActive = async (v: boolean) => {
    setError(undefined);
    try {
      await actions.update.mutateAsync({ id: p.id, isActive: v });
    } catch {
      setError('That did not save. Try again.');
    }
  };
  const remove = async () => {
    if (!confirmDelete) return setConfirmDelete(true);
    try {
      await actions.remove.mutateAsync(p.id);
      navigate('/app/catalog', { replace: true });
    } catch {
      setError('That did not delete. Try again.');
    }
  };

  const inventory = (
    <>
      <p className="type-body-sm flex justify-between">
        <span>In stock</span>
        <span>{p.isMadeToOrder ? 'Made to order' : p.stock}</span>
      </p>
      <p className="type-body-sm flex justify-between border-t border-line pt-3 lg:border-0 lg:pt-0">
        <span>Reserved</span>
        <span>{p.reservedStock}</span>
      </p>
    </>
  );
  const variants =
    p.variants.length > 0 ? (
      <>
        <h2 className="type-title lg:type-subtitle">Variants</h2>
        {p.variants.map((v, i) => (
          <p key={v.id} className={cn('type-body-sm flex items-center justify-between gap-2', i > 0 && 'border-t border-line pt-3 lg:border-0 lg:pt-0')}>
            <span>{v.label}</span>
            <Badge tone="neutral">{Math.max(0, v.stock - v.reservedStock)} left</Badge>
          </p>
        ))}
      </>
    ) : null;
  const availability = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="type-label lg:type-body-sm">Let the AI sell this</p>
        <Switch checked={p.isActive} onChange={(v) => void toggleActive(v)} label="Let the AI sell this" disabled={actions.update.isPending} />
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-3">
        <p className="type-label">Low stock alert</p>
        <p className="type-body-sm text-fg-secondary">Tell me when {p.lowStockThreshold} or fewer are left.</p>
      </div>
      <Link to={`/app/catalog/${p.id}/cancellation`} className="flex items-center gap-2 border-t border-line pt-3">
        <span className="flex flex-1 flex-col gap-1">
          <span className="type-label">Cancellation policy</span>
          <span className="type-body-sm text-fg-secondary">{policySummary(p.cancellationPolicy as PolicyInput | null)}</span>
        </span>
        <ChevronRightIcon className="text-fg-secondary" aria-hidden />
      </Link>
    </>
  );
  const deleteButton = (
    <Button variant="danger" className="self-start" loading={actions.remove.isPending} onClick={() => void remove()}>
      {confirmDelete ? 'Tap again to delete' : 'Delete product'}
    </Button>
  );

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
        <Link to="/app/catalog" aria-label="Back to catalog" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">Product details</p>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="type-display">{p.name}</h1>
            <p className="type-body-sm text-fg-secondary">{formatNairaFromKobo(p.priceKobo)}</p>
          </div>
          <Link to={`/app/catalog/${p.id}/edit`} className={cn(buttonClass(), 'hidden lg:inline-flex')}>
            Edit product
          </Link>
        </div>
        {error && <Banner tone="danger" title={error} />}
        {confirmDelete && <Banner tone="warning" title="Delete this product?" body="The AI stops offering it. Past orders keep their details." />}

        {/* Phone */}
        <div className="flex flex-col gap-4 lg:hidden">
          <Card className="flex flex-col gap-3">{inventory}</Card>
          {variants && <Card className="flex flex-col gap-3">{variants}</Card>}
          <Card className="flex flex-col gap-3">{availability}</Card>
          {deleteButton}
        </div>

        {/* Desktop */}
        <div className="hidden items-start gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="type-subtitle">Inventory</h2>
            {inventory}
            {variants && <div className="flex flex-col gap-4 border-t border-line pt-4">{variants}</div>}
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="type-subtitle">Availability</h2>
            {availability}
            <div className="border-t border-line pt-3">{deleteButton}</div>
          </Card>
        </div>
      </div>
      <footer className="sticky bottom-0 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
        <Link to={`/app/catalog/${p.id}/edit`} className={cn(buttonClass(), 'w-full')}>
          Edit product
        </Link>
      </footer>
    </div>
  );
}
