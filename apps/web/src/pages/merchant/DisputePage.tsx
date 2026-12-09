import { formatNairaFromKobo } from '@venddly/shared';
import { CheckCircle2, Circle, Clock3, ImagePlus, Info, Send } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { DetailHeader, Notice } from '../../components/vm/DetailHeader';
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
  if (!data) return <div className="skeleton" style={{ height: 320, borderRadius: 16 }} aria-busy />;
  if (!dispute) {
    return (
      <div className="card empty-state">
        <p style={{ fontWeight: 800, margin: '0 0 0.5rem', color: 'var(--text-2)' }}>This dispute was not found.</p>
        <Link to={back} className="btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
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

  const rows: Array<{ label: string; ok: boolean; text: string }> = [
    { label: 'Delivery photo or rider details', ok: hasProof, text: sent ? 'Sent' : hasProof ? 'Added' : 'Needed' },
    { label: 'Customer chat', ok: true, text: 'Included' },
    { label: 'Receipt', ok: true, text: 'Ready' },
  ];
  const statusBadge =
    dispute.status === 'OPEN'
      ? { text: 'Open', c: '#d97706' }
      : dispute.status === 'EVIDENCE_SUBMITTED'
        ? { text: 'Proof sent', c: '#3b82f6' }
        : dispute.status === 'WON'
          ? { text: 'Won', c: '#16a34a' }
          : dispute.status === 'LOST'
            ? { text: 'Lost', c: '#ef4444' }
            : { text: dispute.status.toLowerCase().replace(/_/g, ' '), c: '#6b7280' };

  return (
    <div>
      <DetailHeader
        back={back}
        backLabel={`Order #${data.order.orderNumber}`}
        title={`Dispute #${label}`}
        sub={`${data.customer.name ?? 'Customer'} disputed this payment with their bank.`}
        action={
          <span className="badge" style={{ background: `color-mix(in srgb, ${statusBadge.c} 12%, transparent)`, color: statusBadge.c }}>
            {statusBadge.text}
          </span>
        }
      />
      <div className="vd-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {error && <Notice tone="danger" title={error} />}
          {sent && dispute.status === 'EVIDENCE_SUBMITTED' && <Notice tone="success" title="Proof sent. Paystack reviews it and we tell you the result." />}
          {dispute.status === 'LOST' && <Notice tone="info" title="You accepted this dispute. The customer gets the money back." />}
          {confirmAccept && open && <Notice tone="warning" title="Accept the dispute?" body="The customer is refunded. If the order was already paid out, you will owe the amount." />}

          <section className="card-raised animate-fade-up-1" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 0.35rem' }}>Proof to send</h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: 'var(--text-3)' }}>Paystack sends this to the customer's bank. Clear photos win disputes.</p>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {rows.map((r, i) => (
                <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem', borderTop: i ? '1px solid var(--border-subtle)' : 'none' }}>
                  {r.ok ? <CheckCircle2 size={16} color="#16a34a" /> : <Circle size={16} color="#d97706" />}
                  <span style={{ flex: 1, fontSize: '0.86rem', fontWeight: 600 }}>{r.label}</span>
                  <span className="badge" style={{ background: r.ok ? 'rgba(22,163,74,0.1)' : 'rgba(245,158,11,0.1)', color: r.ok ? '#16a34a' : '#d97706' }}>{r.text}</span>
                </div>
              ))}
            </div>
            {proof.length > 0 && <p style={{ margin: '0.75rem 0 0', fontSize: '0.78rem', color: 'var(--text-3)' }}>{proof.length} file(s) ready to send</p>}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple hidden onChange={(e) => void addProof(e.target.files)} />
            {open && (
              <button type="button" className="btn-secondary" style={{ marginTop: '1rem' }} disabled={uploading} onClick={() => fileRef.current?.click()}>
                <ImagePlus size={14} aria-hidden /> {uploading ? 'Uploading...' : 'Add delivery proof'}
              </button>
            )}
          </section>

          {open && (
            <div className="vd-actions animate-fade-up-2">
              <button type="button" className="btn-primary" disabled={actions.evidence.isPending} onClick={() => void send()}>
                <Send size={14} /> {actions.evidence.isPending ? 'Sending...' : 'Send proof'}
              </button>
              <button type="button" className={confirmAccept ? 'btn-danger' : 'btn-ghost'} disabled={actions.acceptDispute.isPending} onClick={() => void accept()}>
                {confirmAccept ? 'Yes, accept the dispute' : 'Accept the dispute'}
              </button>
            </div>
          )}
        </div>

        <aside className="vd-detail-aside" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="pricing-card vd-wallet-banner animate-fade-up-1" style={{ padding: '1.5rem' }}>
            {dispute.dueAt && open && (
              <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock3 size={12} /> Respond by {day(dispute.dueAt)}
              </p>
            )}
            <p style={{ margin: '0.6rem 0 0.2rem', fontSize: '0.8rem', opacity: 0.75 }}>Amount held</p>
            <p className="mono" style={{ margin: 0, fontSize: '2rem', fontWeight: 800 }}>{formatNairaFromKobo(dispute.amountKobo)}</p>
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', opacity: 0.75 }}>
              Order #{data.order.orderNumber} · {data.customer.name ?? 'Customer'}
              {dispute.reason ? ` · ${dispute.reason}` : ''}
            </p>
          </div>
          <div className="card animate-fade-up-2" style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Info size={15} color="#818CF8" /> How disputes work
            </h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-2)', lineHeight: 1.65 }}>
              The amount is held while the dispute is open. Send proof before the deadline. If you accept, the customer is refunded.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
