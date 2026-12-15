import { getCategoryRule, type CategoryProofRequirement, type ProductBlockedReason, type ProofDocumentDto, type ProofType } from '@venddly/shared';
import { FileUp } from 'lucide-react';
import { useRef } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import {
  BLOCKED_COPY,
  PROOF_LABELS,
  PROOF_STATUS_COPY,
  type FieldValues,
  bannedCategories,
  fieldHint,
  formProofs,
  pickable,
  hasConsignmentProof,
  latestProof,
  needsNewProof,
  pickerGroups,
  statementFor,
} from './categoryModel';

/** A proof the merchant has picked in the form, uploaded after the product is saved. */
export interface ProofDraft {
  file?: File;
  number: string;
  expiresAt: string;
  /** For a requirement that accepts one of several documents (oneOf), the one the merchant has. */
  chosenType?: ProofType;
}
export type ProofDrafts = Partial<Record<ProofType, ProofDraft>>;

const PROOF_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const MAX_PROOF_BYTES = 10 * 1024 * 1024;

interface Props {
  categoryId: string;
  onCategory: (id: string) => void;
  values: FieldValues;
  onValue: (key: string, v: string) => void;
  fieldErrors: Record<string, string>;
  declared: boolean;
  onDeclared: (v: boolean) => void;
  declarationError?: string;
  /** Already accepted on the server, so the tick stays on. */
  declarationAccepted: boolean;
  proofs: readonly ProofDocumentDto[];
  drafts: ProofDrafts;
  onDraft: (type: ProofType, d: ProofDraft) => void;
  proofError?: string;
  productId?: string;
  blockedReason?: ProductBlockedReason | null;
}

/** Category picker, the category's own fields, its statement or proof, and what is never allowed in it. */
export function CategorySection(p: Props) {
  const rule = getCategoryRule(p.categoryId);
  return (
    <Card variant="raised" className="flex flex-col gap-3 p-6">
      <h2 className="type-subtitle">Category</h2>
      {p.blockedReason && (
        <Banner tone={BLOCKED_COPY[p.blockedReason].tone} title={BLOCKED_COPY[p.blockedReason].label} body={BLOCKED_COPY[p.blockedReason].body} />
      )}
      <Select
        label="What are you selling?"
        value={p.categoryId}
        onChange={(e) => p.onCategory(e.target.value)}
        hint={p.categoryId ? undefined : 'Choose a category so your AI knows the rules for this product.'}
      >
        <option value="">Choose a category</option>
        {pickerGroups().map((g) => (
          <optgroup key={g.group} label={g.group}>
            {g.rules.map((r) => (
              <option key={r.id} value={r.id} disabled={!pickable(r) && r.id !== p.categoryId}>
                {r.label}
                {r.level === 'BANNED' ? ' (not allowed)' : r.legalStatus === 'PENDING_LEGAL' ? ' (not open yet)' : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </Select>
      <details className="type-body-sm text-fg-secondary">
        <summary className="cursor-pointer">Not allowed on Venddly</summary>
        <p className="mt-1">{bannedCategories().map((r) => r.label).join('. ')}.</p>
      </details>

      {rule && (
        <>
          {rule.ageMin && <Banner tone="info" title="18 and over only" body="Your AI will ask buyers to confirm they are 18 or over before it takes the order." />}
          {rule.fields.length > 0 && (
            <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
              {rule.fields.map((f) =>
                f.kind === 'select' ? (
                  <Select key={f.key} label={f.required ? f.label : `${f.label} (optional)`} value={p.values[f.key] ?? ''} error={p.fieldErrors[f.key]} onChange={(e) => p.onValue(f.key, e.target.value)}>
                    <option value="">Choose</option>
                    {f.options?.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    key={f.key}
                    label={f.required ? f.label : `${f.label} (optional)`}
                    type={f.kind === 'date' ? 'date' : 'text'}
                    inputMode={f.kind === 'number' || f.kind === 'imei' ? 'numeric' : undefined}
                    value={p.values[f.key] ?? ''}
                    error={p.fieldErrors[f.key]}
                    hint={fieldHint(f) ?? (f.options ? `For example: ${f.options.join(', ')}` : undefined)}
                    onChange={(e) => p.onValue(f.key, e.target.value)}
                  />
                ),
              )}
            </div>
          )}
          {statementFor(rule) && (
            <Checkbox
              checked={p.declared || p.declarationAccepted}
              disabled={p.declarationAccepted}
              onChange={(e) => p.onDeclared(e.target.checked)}
              error={p.declarationError}
              label={statementFor(rule)}
            />
          )}
          {formProofs(rule).map((req) => <ProofRow key={req.type} req={req} {...p} />)}
          {hasConsignmentProof(rule) && (
            <Banner
              tone="info"
              title="Moving animals between states needs a permit for each delivery"
              body="A veterinary movement and loading permit is needed for each consignment that crosses a state line. Until you can attach permits to orders, your AI only takes orders for delivery within your own state."
            />
          )}
          {p.proofError && <Banner tone="danger" title={p.proofError} />}
          {rule.bannedVariants && rule.bannedVariants.length > 0 && (
            <div className="type-body-sm text-fg-secondary">
              <p className="type-label text-fg">Never allowed in this category</p>
              <ul className="ml-4 list-disc">
                {rule.bannedVariants.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function ProofRow({ req, proofs, productId, drafts, onDraft }: Props & { req: CategoryProofRequirement & { scope: 'PRODUCT' | 'STORE' } }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const current = latestProof(proofs, req.oneOf ?? req.type, req.scope, productId);
  const draft = drafts[req.type] ?? { number: '', expiresAt: '' };
  const set = (d: Partial<ProofDraft>) => onDraft(req.type, { ...draft, ...d });
  const status = current ? PROOF_STATUS_COPY[current.status] : null;
  return (
    <div className="flex flex-col gap-2 rounded-md border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-label">
          {req.oneOf ? 'One of these licences' : PROOF_LABELS[req.type]}
          {req.optional && <span className="text-fg-secondary"> (only if it applies to you)</span>}
        </p>
        {status && <Badge tone={status.tone}>{status.label}</Badge>}
      </div>
      <p className="type-body-sm text-fg-secondary">
        {req.scope === 'STORE' ? 'One proof covers every product in this category in your store.' : 'Needed for this product.'} Your AI offers it only once the document is verified for listing. This is Venddly's document check, not a regulator's approval.
      </p>
      {current?.status === 'REJECTED' && current.reviewerNote && <p className="type-body-sm text-[var(--text-danger)]">Note from our review: {current.reviewerNote}</p>}
      {needsNewProof(current) && (
        <>
          {req.oneOf && (
            <Select label="Which one do you have?" value={draft.chosenType ?? req.type} onChange={(e) => set({ chosenType: e.target.value as ProofType })}>
              {req.oneOf.map((t) => (
                <option key={t} value={t}>
                  {PROOF_LABELS[t]}
                </option>
              ))}
            </Select>
          )}
          <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
            <Input label="Number on the document (optional)" value={draft.number} onChange={(e) => set({ number: e.target.value })} />
            {req.expires && <Input label="Expiry date (optional)" type="date" value={draft.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} />}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={PROOF_ACCEPT}
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size <= MAX_PROOF_BYTES) set({ file: f });
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <FileUp className="size-4" strokeWidth={1.5} aria-hidden /> {draft.file ? 'Change file' : 'Choose file'}
            </Button>
            <span className="type-body-sm text-fg-secondary">{draft.file ? draft.file.name : 'Photo or PDF, up to 10 MB. Sent for review when you save.'}</span>
          </div>
        </>
      )}
    </div>
  );
}
