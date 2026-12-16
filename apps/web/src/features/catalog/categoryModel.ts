import {
  CATEGORY_RULES,
  type CategoryField,
  type CategoryGroup,
  type CategoryProofRequirement,
  type CategoryRule,
  type ProductBlockedReason,
  type ProofDocumentDto,
  type ProofType,
} from '@venddly/shared';

/** Category picker, category fields and proof copy for the product form (docs/CATEGORY_RULES.md). */

export const GROUP_LABELS: Record<Exclude<CategoryGroup, 'BANNED'>, string> = {
  FASHION: 'Fashion',
  BEAUTY_HEALTH: 'Beauty and health',
  FOOD: 'Food and drink',
  ELECTRONICS_HOME: 'Electronics and home',
  VEHICLES_PROPERTY: 'Vehicles and property',
  ANIMALS_AGRI: 'Animals and farming',
  SERVICES_DIGITAL: 'Services and digital',
};

/** Allowed categories by group, in picker order. Banned ones are listed separately so merchants can see them. */
export function pickerGroups(): Array<{ group: string; rules: CategoryRule[] }> {
  return (Object.keys(GROUP_LABELS) as Array<keyof typeof GROUP_LABELS>).map((g) => ({
    group: GROUP_LABELS[g],
    rules: CATEGORY_RULES.filter((r) => r.group === g && r.level !== 'BANNED'),
  }));
}

/** Merchants can choose a category only if it is open (cleared by the lawyer) and not banned. */
export const pickable = (r: CategoryRule) => r.level !== 'BANNED' && r.legalStatus !== 'PENDING_LEGAL';

/** Picker groups narrowed to categories whose label or group matches the search words; empty groups are dropped. */
export function filterPickerGroups(groups: Array<{ group: string; rules: CategoryRule[] }>, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return groups;
  return groups
    .map((g) => ({ ...g, rules: g.rules.filter((r) => words.every((w) => `${r.label} ${g.group}`.toLowerCase().includes(w))) }))
    .filter((g) => g.rules.length > 0);
}

export const bannedCategories =(): CategoryRule[] => CATEGORY_RULES.filter((r) => r.level === 'BANNED');

export const PROOF_LABELS: Record<ProofType, string> = {
  NAFDAC_REG: 'NAFDAC registration',
  PCN_LICENCE: 'Pharmacy Council of Nigeria licence for online sale',
  NCC_SI_CLASS_LICENCE: 'NCC Sales and Installation licence (Class: small retailers and micro-importers)',
  NCC_SI_MAJOR_LICENCE: 'NCC Sales and Installation licence (Major: manufacturers, importers and major dealers)',
  NAFDAC_FACILITY: 'NAFDAC facility recognition (micro or small scale)',
  EHA_PERMIT: 'Environmental Health Authority premises approval or food-outlet permit',
  TRADER_REG: 'Market or trader registration (state or local government)',
  EHA_VEHICLE_APPROVAL: 'Environmental Health approval for your food delivery vehicle',
  DVS_REG: 'State Director of Veterinary Services registration',
  FARM_REG: 'Farm or hatchery registration',
  VET_MOVEMENT_PERMIT: 'Veterinary movement and loading permit',
  NCC_TYPE_APPROVAL: 'NCC type approval for this model',
  NCC_DEVICE_VERIFICATION: 'NCC device check for this IMEI',
  LASRERA_REG: 'LASRERA registration',
  VET_CERT: 'Vet or vaccination certificate',
  VEHICLE_PAPERS: 'Customs or vehicle registration papers',
  PROFESSIONAL_LICENCE: 'Professional licence',
  FINANCIAL_LICENCE: 'SEC, CBN or NAICOM licence',
  NMDPRA_LICENCE: 'NMDPRA licence',
  NCAA_PERMIT: 'NCAA permit',
  ISSUER_AUTHORISATION: 'Authorisation from the card issuer',
  OTHER: 'Supporting document',
};

export const BLOCKED_COPY: Record<ProductBlockedReason, { label: string; body: string; tone: 'warning' | 'danger' }> = {
  NEEDS_PROOF: { label: 'Needs proof', body: 'Upload the proof below. Your AI will not offer this product until we have checked it.', tone: 'warning' },
  PROOF_PENDING: { label: 'Document being checked', body: 'We are checking your document. Your AI will offer this product once it is verified for listing.', tone: 'warning' },
  PROOF_REJECTED: { label: 'Document not accepted', body: 'We could not accept your document. Read the note and upload a new one.', tone: 'danger' },
  PROOF_EXPIRED: { label: 'Proof expired', body: 'Your proof has expired. Upload a current one so your AI can offer this product again.', tone: 'danger' },
  NEEDS_DECLARATION: { label: 'Needs your confirmation', body: 'Tick the statement below so your AI can offer this product.', tone: 'warning' },
  CATEGORY_NOT_OPEN: { label: 'Category not open yet', body: 'We are still confirming the legal rules for this category, so it is closed for now. Your AI will not offer this product. We will tell you when it opens.', tone: 'warning' },
  NEEDS_CATEGORY: { label: 'Choose a category', body: 'Choose a category for this product. Your AI stopped offering products without one when the grace period ended.', tone: 'warning' },
  BANNED: { label: 'Not allowed', body: 'This category is not allowed on Venddly. Your AI will not offer this product.', tone: 'danger' },
};

export type FieldValues = Record<string, string>;

/** Form strings from stored categoryFields (arrays become comma lists). */
export function toFieldValues(stored: Record<string, string | number | string[]> | undefined): FieldValues {
  const out: FieldValues = {};
  for (const [k, v] of Object.entries(stored ?? {})) out[k] = Array.isArray(v) ? v.join(', ') : String(v);
  return out;
}

/** Stored categoryFields from form strings, keeping only this category's keys. Empty values are dropped. */
export function fromFieldValues(rule: CategoryRule, values: FieldValues): Record<string, string | number | string[]> {
  const out: Record<string, string | number | string[]> = {};
  for (const f of rule.fields) {
    const raw = (values[f.key] ?? '').trim();
    if (!raw) continue;
    if (f.kind === 'number') out[f.key] = Number(raw);
    else if (f.kind === 'multiselect') out[f.key] = raw.split(',').map((s) => s.trim()).filter(Boolean);
    else out[f.key] = raw;
  }
  return out;
}

const IMEI = /^\d{15}$/;

export function validateCategoryFields(rule: CategoryRule, values: FieldValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of rule.fields) {
    const raw = (values[f.key] ?? '').trim();
    if (!raw) {
      if (f.required) errors[f.key] = `Enter the ${f.label.toLowerCase()}.`;
      continue;
    }
    if (f.kind === 'number' && !Number.isFinite(Number(raw))) errors[f.key] = 'Enter a number.';
    if (f.kind === 'imei' && !raw.split(',').every((s) => IMEI.test(s.trim()))) errors[f.key] = 'An IMEI is 15 digits. Dial *#06# on the phone to see it.';
  }
  return errors;
}

export const fieldHint = (f: CategoryField): string | undefined =>
  f.kind === 'imei'
    ? 'Dial *#06# on the phone to see it. For several phones, separate IMEIs with commas.'
    : f.perVariant || f.kind === 'multiselect'
      ? 'For more than one, separate them with commas.'
      : undefined;

/** The newest proof that applies to this requirement: product-level for PRODUCT scope, store-level for STORE scope. */
export function latestProof(
  proofs: readonly ProofDocumentDto[],
  type: ProofType | readonly ProofType[],
  scope: 'PRODUCT' | 'STORE',
  productId: string | undefined,
): ProofDocumentDto | undefined {
  const types: readonly ProofType[] = typeof type === 'string' ? [type] : type;
  return proofs
    .filter((p) => types.includes(p.type) && (scope === 'STORE' ? p.productId === null : Boolean(productId) && p.productId === productId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

export const PROOF_STATUS_COPY: Record<ProofDocumentDto['status'], { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  AWAITING_REVIEW: { label: 'Being checked', tone: 'warning' },
  VERIFIED_FOR_LISTING: { label: 'Verified for listing', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  EXPIRED: { label: 'Expired', tone: 'danger' },
};

/** A new proof is needed when there is none, or the last one was rejected or expired. */
export const needsNewProof = (p: ProofDocumentDto | undefined) => !p || p.status === 'REJECTED' || p.status === 'EXPIRED';

/** Catalog label for a product the AI cannot offer, or that still has no category. Null when all is well. */
export function catalogAttention(p: { categoryId?: string | null; blockedReason?: ProductBlockedReason | null }): { label: string; tone: 'warning' | 'danger' | 'neutral' } | null {
  if (p.blockedReason) return { label: BLOCKED_COPY[p.blockedReason].label, tone: BLOCKED_COPY[p.blockedReason].tone };
  if (!p.categoryId) return { label: 'Choose a category', tone: 'neutral' };
  return null;
}

/** What the merchant confirms when listing: the category's own statement, or for proof categories a responsibility statement. */
export const PROOF_STATEMENT = 'The proof I give for this product is true and current. As the seller, I am responsible for this product being legal, safe and correctly described.';
export const statementFor = (rule: CategoryRule | undefined): string | undefined =>
  rule?.declaration ?? (rule?.level === 'PROOF' ? PROOF_STATEMENT : undefined);

/** Proofs the merchant uploads on the product form. Consignment proofs (for example animal movement permits) belong to an order, not the listing. */
export const formProofs = (rule: CategoryRule | undefined) =>
  (rule?.proof ?? []).filter((r): r is CategoryProofRequirement & { scope: 'PRODUCT' | 'STORE' } => r.scope !== 'CONSIGNMENT');

export const hasConsignmentProof = (rule: CategoryRule | undefined) => (rule?.proof ?? []).some((r) => r.scope === 'CONSIGNMENT');
