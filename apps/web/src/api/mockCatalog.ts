import { evaluateProductSellability, getCategoryRule, type ProofDocumentDto, type ProductWithVariants } from '@venddly/shared';

/** Stateful catalog sample data (Figma Catalog screens). */
const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
let n = 10;
const product = (id: string, name: string, priceKobo: number, stock: number, extra: Partial<ProductWithVariants> = {}): ProductWithVariants => ({
  id,
  storeId: STORE,
  name,
  description: null,
  category: null,
  priceKobo,
  stock,
  reservedStock: 0,
  soldCount: 0,
  lowStockThreshold: 3,
  isMadeToOrder: false,
  isActive: true,
  imageUrls: [],
  cancellationPolicy: null,
  variants: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...extra,
});

const products: ProductWithVariants[] = [
  product('p1', 'Ankara bag', 18_500_00, 10, {
    reservedStock: 2,
    variants: [
      { id: 'v1', productId: 'p1', label: 'Red', sku: null, priceKobo: 18_500_00, stock: 5, reservedStock: 0 },
      { id: 'v2', productId: 'p1', label: 'Blue', sku: null, priceKobo: 18_500_00, stock: 5, reservedStock: 0 },
    ],
  }),
  product('p2', 'Ankara scarf', 6_000_00, 2),
  product('p3', 'Leather slides', 12_000_00, 0),
  product('p4', 'Shea butter (250 g)', 3_500_00, 20, { categoryId: 'handmade_cosmetics', categoryFields: { nafdacNumber: 'A1-0000', expiryDate: '2027-10-01' } }),
];

/** Sample proofs: one pending NAFDAC proof for the shea butter. */
const proofs: ProofDocumentDto[] = [
  { id: 'pr1', storeId: STORE, productId: 'p4', type: 'NAFDAC_REG', number: 'A1-0000', fileUrl: 'https://files.venddly.app/sample-proof.pdf', issuedAt: null, expiresAt: '2028-01-01T00:00:00.000Z', status: 'AWAITING_REVIEW', reviewerNote: null, createdAt: new Date().toISOString() },
];

/** Adds sellable and blockedReason the way the API does. */
const out = (p: ProductWithVariants): ProductWithVariants => ({
  ...p,
  ...evaluateProductSellability({ productId: p.id, categoryId: p.categoryId, declarationAcceptedAt: p.declarationAcceptedAt, proofs }),
});
type Body = Partial<ProductWithVariants> & { acceptDeclaration?: boolean };
const banned = (b: Body) => {
  const rule = b.categoryId ? getCategoryRule(b.categoryId) : undefined;
  return b.categoryId && (!rule || rule.level === 'BANNED')
    ? { __status: 400, error: { code: 'BANNED_CATEGORY', message: 'This product category is not allowed on Venddly.' } }
    : rule?.legalStatus === 'PENDING_LEGAL'
      ? { __status: 400, error: { code: 'CATEGORY_NOT_OPEN', message: 'This category is not open yet.' } }
      : null;
};
const declared = (b: Body) => (b.acceptDeclaration ? { declarationAcceptedAt: new Date().toISOString() } : {});

const body = (init: RequestInit): Body => (typeof init.body === 'string' ? (JSON.parse(init.body) as Body) : {});
const notFound = { __status: 404, error: { code: 'NOT_FOUND', message: 'Product not found.' } };
type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
const P = '^\\/api\\/v1\\/stores\\/[^/]+\\/products';

export const catalogRoutes: Array<[string, RegExp, Handler]> = [
  [
    'GET',
    new RegExp(`${P}$`),
    (_m, _i, url) => {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const hidden = url.searchParams.get('includeHidden') === 'true';
      return { items: products.filter((p) => (hidden || p.isActive) && (!q || p.name.toLowerCase().includes(q))).map(out), nextCursor: null, aiIndexedCount: Math.max(0, products.length - 1), productCount: products.length };
    },
  ],
  [
    'GET',
    new RegExp(`${P}\\/([^/]+)$`),
    (m) => {
      const p = products.find((x) => x.id === m[1]);
      return p ? { product: out(p) } : notFound;
    },
  ],
  ['POST', new RegExp(`${P}\\/bulk-import$`), () => ({ addedCount: 0, failedRows: [{ row: 2, reason: 'Sample data: imports are not saved' }] })],
  ['POST', new RegExp(`${P}\\/upload-url$`), () => ({ uploadUrl: 'mock://upload', publicUrl: `https://images.venddly.app/sample-${n++}.jpg` })],
  [
    'POST',
    new RegExp(`${P}$`),
    (_m, init) => {
      const { acceptDeclaration: _a, ...b } = body(init);
      const err = banned(b);
      if (err) return err;
      const p = product(`p${n++}`, b.name ?? 'Product', b.priceKobo ?? 0, b.stock ?? 0, { ...b, ...declared(body(init)), variants: [] });
      products.unshift(p);
      return { __status: 201, product: out(p) };
    },
  ],
  [
    'PATCH',
    new RegExp(`${P}\\/([^/]+)$`),
    (m, init) => {
      const i = products.findIndex((p) => p.id === m[1]);
      if (i < 0) return notFound;
      const { variants: _v, acceptDeclaration: _a, ...rest } = body(init);
      const err = banned(rest);
      if (err) return err;
      products[i] = { ...products[i]!, ...rest, ...declared(body(init)) };
      return { product: out(products[i]!) };
    },
  ],
  [
    'DELETE',
    new RegExp(`${P}\\/([^/]+)$`),
    (m) => {
      const i = products.findIndex((p) => p.id === m[1]);
      if (i >= 0) products.splice(i, 1);
      return { ok: true };
    },
  ],
];

const PR = '^\\/api\\/v1\\/stores\\/[^/]+\\/proofs';
export const proofRoutes: Array<[string, RegExp, Handler]> = [
  ['POST', new RegExp(`${PR}\\/upload-url$`), () => ({ uploadUrl: 'mock://upload', publicUrl: `https://files.venddly.app/proof-${n++}.pdf` })],
  ['GET', new RegExp(`${PR}$`), () => ({ items: proofs })],
  [
    'POST',
    new RegExp(`${PR}$`),
    (_m, init) => {
      const b = JSON.parse(String(init.body)) as Pick<ProofDocumentDto, 'productId' | 'type' | 'number' | 'fileUrl' | 'expiresAt'>;
      const proof: ProofDocumentDto = { id: `pr${n++}`, storeId: STORE, issuedAt: null, status: 'AWAITING_REVIEW', reviewerNote: null, createdAt: new Date().toISOString(), ...b, productId: b.productId ?? null, number: b.number ?? null, expiresAt: b.expiresAt ?? null };
      proofs.unshift(proof);
      return { __status: 201, proof };
    },
  ],
  [
    'DELETE',
    new RegExp(`${PR}\\/([^/]+)$`),
    (m) => {
      const i = proofs.findIndex((p) => p.id === m[1]);
      if (i >= 0 && proofs[i]!.status !== 'AWAITING_REVIEW') return { __status: 409, error: { code: 'PROOF_NOT_PENDING', message: 'Only pending proof documents can be deleted.' } };
      if (i >= 0) proofs.splice(i, 1);
      return { ok: true };
    },
  ],
  [
    'GET',
    /^\/api\/v1\/admin\/proofs$/,
    (_m, _i, url) => {
      const status = url.searchParams.get('status') ?? 'AWAITING_REVIEW';
      return {
        items: proofs
          .filter((p) => status === 'ALL' || p.status === status)
          .map((p) => {
            const prod = products.find((x) => x.id === p.productId);
            return { ...p, storeName: "Mama Cee's Fabrics", productName: prod?.name ?? null, productCategoryId: prod?.categoryId ?? null };
          }),
      };
    },
  ],
  [
    'PATCH',
    /^\/api\/v1\/admin\/proofs\/([^/]+)$/,
    (m, init) => {
      const i = proofs.findIndex((p) => p.id === m[1]);
      if (i < 0) return { __status: 404, error: { code: 'NOT_FOUND', message: 'Proof document not found.' } };
      const b = JSON.parse(String(init.body)) as { status: 'VERIFIED_FOR_LISTING' | 'REJECTED'; reviewerNote?: string | null };
      proofs[i] = { ...proofs[i]!, status: b.status, reviewerNote: b.reviewerNote ?? null };
      return { proof: proofs[i] };
    },
  ],
];
