import { prisma } from '@venddly/db';

const EMBEDDING_MODEL = 'text-embedding-3-small';
const EMBEDDING_DIMS = 512;

export async function generateEmbedding512(text: string): Promise<number[] | null> {
  const apiKey = process.env['OPENAI_API_KEY']?.trim();
  const clean = text.trim();
  if (!apiKey || !clean) return null;

  try {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        input: clean.slice(0, 6000),
        dimensions: EMBEDDING_DIMS,
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    const vec = json.data?.[0]?.embedding;
    if (!Array.isArray(vec) || vec.length !== EMBEDDING_DIMS) return null;
    return vec;
  } catch {
    return null;
  }
}

function toVectorLiteral(vec: number[]): string {
  return `[${vec.map((n) => (Number.isFinite(n) ? n : 0)).join(',')}]`;
}

/**
 * Generates and stores a 512-dim pgvector embedding for a product (including its variants).
 */
export async function indexProductEmbedding(productId: string): Promise<boolean> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { variants: true },
  });
  if (!product || product.deletedAt) return false;

  const variantText = product.variants.map((v) => `${v.label}${v.sku ? ` (${v.sku})` : ''}`).join(', ');
  const doc = [
    product.name,
    product.category ? `Category: ${product.category}` : '',
    product.description ? product.description : '',
    variantText ? `Variants: ${variantText}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const vec = await generateEmbedding512(doc);
  if (!vec) return false;

  const literal = toVectorLiteral(vec);
  await prisma.$executeRaw`
    UPDATE products
    SET embedding = ${literal}::vector
    WHERE id = ${productId}
  `;
  return true;
}

/**
 * Semantic cosine similarity search against pgvector `products.embedding`.
 * Returns ranked product IDs (caller falls back to keyword search when empty).
 */
export async function semanticSearchProductIds(
  storeId: string,
  query: string,
  limit = 8,
): Promise<string[]> {
  const vec = await generateEmbedding512(query);
  if (!vec) return [];

  try {
    const literal = toVectorLiteral(vec);
    const rows = await prisma.$queryRaw<Array<{ id: string; distance: number }>>`
      SELECT id, (embedding <=> ${literal}::vector) AS distance
      FROM products
      WHERE "storeId" = ${storeId}
        AND "isActive" = true
        AND "deletedAt" IS NULL
        AND embedding IS NOT NULL
      ORDER BY embedding <=> ${literal}::vector ASC
      LIMIT ${limit}
    `;
    return rows.filter((r) => r.distance <= 0.72).map((r) => r.id);
  } catch {
    return [];
  }
}

/**
 * Counts how many active (non-deleted) products in a store have a stored pgvector embedding.
 */
export async function getCatalogIndexStats(
  storeId: string,
): Promise<{ aiIndexedCount: number; productCount: number }> {
  try {
    const rows = await prisma.$queryRaw<Array<{ total: bigint; indexed: bigint }>>`
      SELECT
        COUNT(*) AS total,
        COUNT(embedding) AS indexed
      FROM products
      WHERE "storeId" = ${storeId}
        AND "deletedAt" IS NULL
    `;
    const row = rows[0];
    return {
      productCount: Number(row?.total ?? 0),
      aiIndexedCount: Number(row?.indexed ?? 0),
    };
  } catch {
    const total = await prisma.product.count({ where: { storeId, deletedAt: null } });
    return { productCount: total, aiIndexedCount: 0 };
  }
}
