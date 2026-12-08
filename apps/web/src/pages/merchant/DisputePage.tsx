import { formatNairaFromKobo } from '@venddly/shared';
import { ArrowLeft, ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ACTION_ERROR, useOrder, useOrderActions } from '../../features/orders/useOrders';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });

/** Figma "Dispute #D-318" (31:1974, web 31:2764). Proof goes to R2, then to POST /disputes/:id/evidence. */
export function DisputePage() {
  const { orderId = '', disputeId = '' } = useParams();
  const { data } = useOrder(orderId);
  const actions = useOrderActions(orderId);
  const fileRef = useRef<HTMLInputElement>(null);
  const [proof, setProof] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>();
  const [confirmAccept, setConfirmAccept] = useState(false);
  const back = `/app/orders/${orderId}`;

  const dispute = data?.disputes.find((d) => d.id === disputeId);
  if (!data) return <div aria-busy />;
  if (!dispute) {
    return (
      <div className="flex flex-col items-start gap-2 p-4">
        <p className="type-label">This dispute was not found.</p>
        <Link to={back} className="type-label text-accent">
          Back to the order
        </Link>
      </div>
    );
  }
  const open = dispute.status === 'OPEN';
  const sent = dispute.evidenceUrls.length > 0;
  const hasProof = sent || proof.length > 0;
  const label = `D-${dispute.id.replace(/\D/g, '').slice(-3) || dispute.id.slice(0, 4).toUpperCase()}`;

  const addProof = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(undefined);
    setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, 5)) {
        const url = await actions.uploadProof(dispute.id, f);
        setProof((p) => [...p, url]);
      }
    } catch {
      setError('A file did not upload. Use a photo or PDF under 5 MB.');
    } finally {
      setUploading(false);
    }
  };
  const send = async () => {
    if (!proof.length) return setError('Add a delivery photo or rider details first.');
    setError(undefined);
    try {
      await actions.evidence.mutateAsync({ disputeId: dispute.id, evidenceUrls: [...dispute.evidenceUrls, ...proof] });
      setProof([]);
    } catch {
      setError(ACTION_ERROR);
    }
  };
  const accept = async () => {
    if (!confirmAccept) return setConfirmAccept(true);
    setError(undefined);
    try {
      await actions.acceptDispute.mutateAsync(dispute.id);
    } catch {
      setError(ACTION_ERROR);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:border-0 lg:bg-transparent lg:px-0">
        <Link to={back} aria-label="Back to order" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">Orders</p>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-0">
        <h1 className="type-display">Dispute #{label}</h1>
        {error && <Banner tone="danger" title={error} />}
        {sent && open === false && dispute.status === 'UNDER_REVIEW' && (
          <p className="type-label rounded-lg bg-success-subtle p-4 text-success" role="status">
            Proof sent. Paystack reviews it and we tell you the result.
          </p>
        )}
        {dispute.status === 'LOST' && (
          <p className="type-label rounded-lg bg-subtle p-4" role="status">
            You accepted this dispute. The customer gets the money back.
          </p>
        )}
        {confirmAccept && open && (
          <Banner tone="warning" title="Accept the dispute?" body="The customer is refunded. If the order was already paid out, you will owe the amount." />
        )}
        <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
          {dispute.dueAt && open && <p className="type-caption uppercase text-warning">Respond by {day(dispute.dueAt)}</p>}
          <p className="type-body-sm text-fg-secondary">Amount held</p>
          <p className="type-display">{formatNairaFromKobo(dispute.amountKobo)}</p>
          <p className="type-body-sm text-fg-secondary">
            Order #{data.order.orderNumber} · {data.customer.name ?? 'Customer'}
            {dispute.reason ? ` · ${dispute.reason}` : ''}
          </p>
        </div>
        <Card className="flex flex-col gap-3">
          <h2 className="type-subtitle">Proof to send</h2>
          <div className="flex items-center justify-between gap-2">
            <p className="type-body-sm">Delivery photo or rider details</p>
            <Badge tone={hasProof ? 'success' : 'warning'}>{sent ? 'Sent' : hasProof ? 'Added' : 'Needed'}</Badge>
          </div>
          {proof.length > 0 && <p className="type-caption text-fg-secondary">{proof.length} file(s) ready to send</p>}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple hidden onChange={(e) => void addProof(e.target.files)} />
          {open && (
            <Button variant="secondary" className="self-start" loading={uploading} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" strokeWidth={1.5} aria-hidden /> Add delivery proof
            </Button>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            <p className="type-body-sm">Customer chat</p>
            <Badge tone="success">Included</Badge>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
            <p className="type-body-sm">Receipt</p>
            <Badge tone="success">Ready</Badge>
          </div>
        </Card>
        <p className="type-caption text-fg-secondary">The amount is held while the dispute is open.</p>
      </div>
      {open && (
        <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:flex-row lg:border-0 lg:bg-transparent lg:px-0">
          <Button className="w-full lg:w-auto lg:min-w-40" loading={actions.evidence.isPending} onClick={() => void send()}>
            Send proof
          </Button>
          <Button variant="ghost" className="w-full lg:w-auto" loading={actions.acceptDispute.isPending} onClick={() => void accept()}>
            {confirmAccept ? 'Yes, accept the dispute' : 'Accept the dispute'}
          </Button>
        </footer>
      )}
    </div>
  );
}
