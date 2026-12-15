import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCategoryRule } from '@venddly/shared';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { api } from '../../api';
import { type AdminProof, type AdminProofFilter, adminKeys, listAdminProofs, reviewProof } from '../../api/admin';
import { ApiError } from '../../api/client';
import { Logo } from '../../components/brand/Logo';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FilterPills } from '../../components/ui/FilterPills';
import { Input } from '../../components/ui/Input';
import { PROOF_LABELS, PROOF_STATUS_COPY } from '../../features/catalog/categoryModel';

/** Venddly staff area. The API decides who is staff (ADMIN_EMAILS / ADMIN_USER_IDS); this page only shows what it returns. */
const SECTIONS = [{ to: '/admin/proofs', label: 'Proof review' }] as const;

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
        <div className="flex items-center gap-3">
          <Logo size="sm" />
          <Badge tone="accent">Admin</Badge>
        </div>
        <nav className="flex gap-2" aria-label="Admin sections">
          {SECTIONS.map((s) => (
            <NavLink key={s.to} to={s.to} className={({ isActive }) => `vd-round-pill${isActive ? ' active' : ''}`}>
              {s.label}
            </NavLink>
          ))}
          <Link to="/app" className="btn-ghost btn-sm">
            Back to the app
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}

const FILTERS: Array<{ value: AdminProofFilter; label: string }> = [
  { value: 'AWAITING_REVIEW', label: 'To review' },
  { value: 'VERIFIED_FOR_LISTING', label: 'Verified for listing' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'ALL', label: 'All' },
];

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not given');

export function AdminProofsPage() {
  const [status, setStatus] = useState<AdminProofFilter>('AWAITING_REVIEW');
  const q = useQuery({ queryKey: adminKeys.proofs(status), queryFn: () => listAdminProofs(api, status), retry: false });
  const denied = q.error instanceof ApiError && (q.error.status === 401 || q.error.status === 403);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="type-title">Proof review</h1>
        <p className="type-body-sm text-fg-secondary">
          Check each document with care: it should match the product and store, be current, and pass the issuing authority's checker where one exists (for example NAFDAC, or for phones the NCC licence, model type approval and a device check for each IMEI). Verifying for listing is an administrative document check, not a regulatory approval. Never describe a product as approved or certified by Venddly.
        </p>
      </div>
      <FilterPills label="Filter proofs" options={FILTERS} value={status} onChange={setStatus} />
      {denied ? (
        <Banner tone="danger" title="This area is for Venddly staff" body="Sign in with an admin account to review proofs." />
      ) : q.isError ? (
        <Banner tone="danger" title="We could not load proofs." action={<Button variant="secondary" size="sm" onClick={() => void q.refetch()}>Try again</Button>} />
      ) : q.isPending ? (
        <div aria-busy className="skeleton h-40 rounded-md" />
      ) : q.data.items.length === 0 ? (
        <Card className="p-6">
          <p className="type-body-sm text-fg-secondary">{status === 'AWAITING_REVIEW' ? 'Nothing to review. New uploads appear here.' : 'No proofs with this status.'}</p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {q.data.items.map((p) => (
            <li key={p.id}>
              <ProofCard proof={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProofCard({ proof }: { proof: AdminProof }) {
  const qc = useQueryClient();
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string>();
  const review = useMutation({
    mutationFn: (status: 'VERIFIED_FOR_LISTING' | 'REJECTED') => reviewProof(api, proof.id, { status, reviewerNote: note.trim() || null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'proofs'] }),
  });
  const reject = () => {
    if (!note.trim()) return setNoteError('Say why, so the merchant knows what to fix.');
    setNoteError(undefined);
    review.mutate('REJECTED');
  };
  const s = PROOF_STATUS_COPY[proof.status];
  const category = getCategoryRule(proof.productCategoryId)?.label;
  const expired = proof.expiresAt !== null && new Date(proof.expiresAt).getTime() < Date.now();
  return (
    <Card variant="raised" className="flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="type-label">{PROOF_LABELS[proof.type]}</p>
          <p className="type-body-sm text-fg-secondary">
            {proof.storeName} · {proof.productName ? `${proof.productName}${category ? ` (${category})` : ''}` : 'Whole store'}
          </p>
        </div>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Number', proof.number ?? 'Not given'],
          ['Expires', day(proof.expiresAt)],
          ['Uploaded', day(proof.createdAt)],
          ['Note', proof.reviewerNote ?? 'None'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="type-caption text-fg-secondary">{k}</dt>
            <dd className="type-body-sm m-0 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {expired && proof.status === 'AWAITING_REVIEW' && <Banner tone="warning" title="The expiry date given has already passed." />}
      <a href={proof.fileUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm self-start no-underline">
        <ExternalLink className="size-4" strokeWidth={1.5} aria-hidden /> Open document
      </a>
      {proof.status === 'AWAITING_REVIEW' && (
        <div className="flex flex-col gap-2">
          <Input label="Note to the merchant (needed if you do not accept)" value={note} error={noteError} onChange={(e) => setNote(e.target.value)} />
          {review.isError && <Banner tone="danger" title="That did not save. Try again." />}
          <div className="flex flex-wrap gap-2">
            <Button loading={review.isPending && review.variables === 'VERIFIED_FOR_LISTING'} disabled={review.isPending} onClick={() => review.mutate('VERIFIED_FOR_LISTING')}>
              Verify for listing
            </Button>
            <Button variant="danger" loading={review.isPending && review.variables === 'REJECTED'} disabled={review.isPending} onClick={reject}>
              Do not accept
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
