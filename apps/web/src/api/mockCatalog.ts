import type { ProductWithVariants } from '@venddly/shared';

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
];

const body = (init: RequestInit) => (typeof init.body === 'string' ? (JSON.parse(init.body) as Partial<ProductWithVariants>) : {});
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
      return { items: products.filter((p) => (hidden || p.isActive) && (!q || p.name.toLowerCase().includes(q))), nextCursor: null, aiIndexedCount: Math.max(0, products.length - 1), productCount: products.length };
    },
  ],
  [
    'GET',
    new RegExp(`${P}\\/([^/]+)$`),
    (m) => {
      const p = products.find((x) => x.id === m[1]);
      return p ? { product: p } : notFound;
    },
  ],
  ['POST', new RegExp(`${P}\\/bulk-import$`), () => ({ addedCount: 0, failedRows: [{ row: 2, reason: 'Sample data: imports are not saved' }] })],
  ['POST', new RegExp(`${P}\\/upload-url$`), () => ({ uploadUrl: 'mock://upload', publicUrl: `https://images.venddly.app/sample-${n++}.jpg` })],
  [
    'POST',
    new RegExp(`${P}$`),
    (_m, init) => {
      const b = body(init);
      const p = product(`p${n++}`, b.name ?? 'Product', b.priceKobo ?? 0, b.stock ?? 0, { ...b, variants: [] });
      products.unshift(p);
      return { __status: 201, product: p };
    },
  ],
  [
    'PATCH',
    new RegExp(`${P}\\/([^/]+)$`),
    (m, init) => {
      const i = products.findIndex((p) => p.id === m[1]);
      if (i < 0) return notFound;
      const { variants: _v, ...rest } = body(init);
      products[i] = { ...products[i]!, ...rest };
      return { product: products[i] };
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
