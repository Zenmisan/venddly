import type { FastifyInstance } from 'fastify';
import * as XLSX from 'xlsx';
import { prisma } from '@venddly/db';
import { getCatalogIndexStats } from '@venddly/ai-engine';
import { embedProductQueue } from '@venddly/workers';
import {
  adjustStockSchema,
  aiRuleSchema,
  CATEGORY_GRACE_PERIOD_ENDS_AT,
  createProductSchema,
  createProofDocumentSchema,
  deliveryZoneSchema,
  evaluateProductSellability,
  getCategoryRule,
  getProofTypeLabel,
  reviewProofDocumentSchema,
  type ProofDocumentDto,
  type ProofStatus,
  type ProofType,
} from '@venddly/shared';
import { createR2PresignedPutUrl, validateUploadRequest } from '../lib/r2';
import { requireStoreRole } from '../middleware/auth';
import { logAdminAction, requireAdmin } from './admin';

const ALLOWED_PROOF_MIME_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['application/pdf', 'pdf'],
]);

function serializeProof(p: {
  id: string;
  storeId: string;
  productId: string | null;
  type: string;
  number: string | null;
  fileUrl: string;
  issuedAt: Date | null;
  expiresAt: Date | null;
  status: string;
  reviewerNote: string | null;
  createdAt: Date;
}): ProofDocumentDto {
  return {
    id: p.id,
    storeId: p.storeId,
    productId: p.productId,
    type: p.type as ProofType,
    number: p.number,
    fileUrl: p.fileUrl,
    issuedAt: p.issuedAt ? p.issuedAt.toISOString() : null,
    expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
    status: p.status as ProofStatus,
    reviewerNote: p.reviewerNote,
    createdAt: p.createdAt.toISOString(),
  };
}

function withSellability<
  T extends {
    id: string;
    categoryId: string | null;
    categoryFields: unknown;
    declarationAcceptedAt: Date | null;
  },
>(
  product: T,
  proofs: ReadonlyArray<{ productId: string | null; type: string; status: string; expiresAt: Date | null }>,
  now = new Date(),
) {
  const graceEndsAt = process.env['CATEGORY_GRACE_ENDS_AT'] || CATEGORY_GRACE_PERIOD_ENDS_AT;
  const { sellable, blockedReason } = evaluateProductSellability(
    {
      productId: product.id,
      categoryId: product.categoryId,
      declarationAcceptedAt: product.declarationAcceptedAt,
      proofs,
    },
    now,
    graceEndsAt,
  );
  return {
    ...product,
    categoryFields: (product.categoryFields ?? {}) as Record<string, string | number | string[]>,
    declarationAcceptedAt: product.declarationAcceptedAt ? product.declarationAcceptedAt.toISOString() : null,
    sellable,
    blockedReason,
  };
}

export async function registerCatalogRoutes(app: FastifyInstance) {
  app.get<{
    Params: { storeId: string };
    Querystring: { q?: string; category?: string; categoryId?: string; includeHidden?: string; cursor?: string; limit?: string };
  }>(
    '/api/v1/stores/:storeId/products',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId);
      if (!access) return;

      const limit = Math.min(100, Math.max(1, Number(request.query.limit || 25)));
      const q = request.query.q?.trim();
      const includeHidden = request.query.includeHidden === 'true';
      const [items, indexStats, proofs] = await Promise.all([
        prisma.product.findMany({
          where: {
            storeId: request.params.storeId,
            deletedAt: null,
            ...(includeHidden ? {} : { isActive: true }),
            ...(request.query.category ? { category: request.query.category } : {}),
            ...(request.query.categoryId ? { categoryId: request.query.categoryId } : {}),
            ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] } : {}),
          },
          include: { variants: true },
          orderBy: { createdAt: 'desc' },
          take: limit + 1,
          ...(request.query.cursor ? { cursor: { id: request.query.cursor }, skip: 1 } : {}),
        }),
        getCatalogIndexStats(request.params.storeId),
        prisma.proofDocument.findMany({
          where: { storeId: request.params.storeId },
          select: { productId: true, type: true, status: true, expiresAt: true },
        }),
      ]);

      const now = new Date();
      const hasMore = items.length > limit;
      const sliced = (hasMore ? items.slice(0, limit) : items).map((p) => withSellability(p, proofs, now));
      return {
        items: sliced,
        nextCursor: hasMore ? (sliced[sliced.length - 1]?.id ?? null) : null,
        aiIndexedCount: indexStats.aiIndexedCount,
        productCount: indexStats.productCount,
      };
    },
  );

  app.get<{ Params: { storeId: string; productId: string } }>(
    '/api/v1/stores/:storeId/products/:productId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId);
      if (!access) return;

      const [product, proofs] = await Promise.all([
        prisma.product.findFirst({
          where: { id: request.params.productId, storeId: request.params.storeId, deletedAt: null },
          include: { variants: true },
        }),
        prisma.proofDocument.findMany({
          where: { storeId: request.params.storeId, OR: [{ productId: null }, { productId: request.params.productId }] },
          select: { productId: true, type: true, status: true, expiresAt: true },
        }),
      ]);
      if (!product) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found.' } });
      return { product: withSellability(product, proofs) };
    },
  );

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/products', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
    if (!access) return;

    const parsed = createProductSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid product details.', fieldErrors: parsed.error.flatten().fieldErrors } });
    }

    const { variants, cancellationPolicy, acceptDeclaration, categoryId, categoryFields, ...rest } = parsed.data;
    if (categoryId) {
      const rule = getCategoryRule(categoryId);
      if (!rule || rule.level === 'BANNED') {
        return reply.status(400).send({
          error: { code: 'BANNED_CATEGORY', message: 'This product category is not allowed on Venddly.' },
        });
      }
      if (rule.legalStatus === 'PENDING_LEGAL') {
        return reply.status(400).send({
          error: { code: 'CATEGORY_NOT_OPEN', message: 'This category is not open for listing yet.' },
        });
      }
    }

    const product = await prisma.product.create({
      data: {
        ...rest,
        storeId: request.params.storeId,
        ...(categoryId !== undefined ? { categoryId } : {}),
        ...(categoryFields !== undefined ? { categoryFields } : {}),
        ...(acceptDeclaration ? { declarationAcceptedAt: new Date() } : {}),
        ...(cancellationPolicy ? { cancellationPolicy } : {}),
        variants: { create: variants.map(({ id: _id, ...v }) => v) },
      },
      include: { variants: true },
    });
    const proofs = await prisma.proofDocument.findMany({
      where: { storeId: request.params.storeId, productId: null },
      select: { productId: true, type: true, status: true, expiresAt: true },
    });
    await embedProductQueue.add(`embed:${product.id}`, { productId: product.id, storeId: request.params.storeId }).catch(() => {});
    return reply.status(201).send({ product: withSellability(product, proofs) });
  });

  app.patch<{ Params: { storeId: string; productId: string } }>(
    '/api/v1/stores/:storeId/products/:productId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
      if (!access) return;

      const parsed = createProductSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid product update.' } });
      }

      const existing = await prisma.product.findFirst({
        where: { id: request.params.productId, storeId: request.params.storeId, deletedAt: null },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found.' } });

      const { variants, acceptDeclaration, categoryId, categoryFields, ...rest } = parsed.data;
      if (categoryId) {
        const rule = getCategoryRule(categoryId);
        if (!rule || rule.level === 'BANNED') {
          return reply.status(400).send({
            error: { code: 'BANNED_CATEGORY', message: 'This product category is not allowed on Venddly.' },
          });
        }
        if (rule.legalStatus === 'PENDING_LEGAL') {
          return reply.status(400).send({
            error: { code: 'CATEGORY_NOT_OPEN', message: 'This category is not open for listing yet.' },
          });
        }
      }

      const product = await prisma.$transaction(async (tx) => {
        if (variants !== undefined) {
          await tx.productVariant.deleteMany({ where: { productId: existing.id } });
        }
        return tx.product.update({
          where: { id: existing.id },
          data: {
            ...rest,
            ...(categoryId !== undefined ? { categoryId } : {}),
            ...(categoryFields !== undefined ? { categoryFields } : {}),
            ...(acceptDeclaration === true ? { declarationAcceptedAt: new Date() } : {}),
            ...(variants !== undefined ? { variants: { create: variants.map(({ id: _id, ...v }) => v) } } : {}),
          },
          include: { variants: true },
        });
      });
      const proofs = await prisma.proofDocument.findMany({
        where: { storeId: request.params.storeId, OR: [{ productId: null }, { productId: product.id }] },
        select: { productId: true, type: true, status: true, expiresAt: true },
      });
      await embedProductQueue.add(`embed:${product.id}`, { productId: product.id, storeId: request.params.storeId }).catch(() => {});
      return { product: withSellability(product, proofs) };
    },
  );

  app.delete<{ Params: { storeId: string; productId: string } }>(
    '/api/v1/stores/:storeId/products/:productId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
      if (!access) return;
      await prisma.product.updateMany({
        where: { id: request.params.productId, storeId: request.params.storeId, deletedAt: null },
        data: { deletedAt: new Date(), isActive: false },
      });
      return { ok: true };
    },
  );

  app.post<{ Params: { storeId: string; productId: string } }>(
    '/api/v1/stores/:storeId/products/:productId/stock',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
      if (!access) return;

      const parsed = adjustStockSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid stock delta.' } });
      }

      const product = await prisma.product.findFirst({
        where: { id: request.params.productId, storeId: request.params.storeId },
      });
      if (!product) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found.' } });

      if (parsed.data.variantId) {
        const variant = await prisma.productVariant.findFirst({
          where: { id: parsed.data.variantId, productId: product.id },
        });
        if (!variant) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Variant not found.' } });
        const nextStock = Math.max(0, variant.stock + parsed.data.delta);
        const updated = await prisma.productVariant.update({ where: { id: variant.id }, data: { stock: nextStock } });
        return { stock: updated.stock, reservedStock: updated.reservedStock, isLowStock: updated.stock <= product.lowStockThreshold };
      }

      const nextStock = Math.max(0, product.stock + parsed.data.delta);
      const updated = await prisma.product.update({ where: { id: product.id }, data: { stock: nextStock } });
      return { stock: updated.stock, reservedStock: updated.reservedStock, isLowStock: updated.stock <= updated.lowStockThreshold };
    },
  );

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/products/upload-url', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
    if (!access) return;

    const { contentType = '', sizeBytes = 0 } = (request.body ?? {}) as { contentType?: string; sizeBytes?: number };
    const check = validateUploadRequest(contentType, sizeBytes);
    if (!check.ok) {
      return reply.status(400).send({ error: { code: 'INVALID_UPLOAD', message: check.message } });
    }

    const objectKey = `stores/${request.params.storeId}/products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${check.ext}`;
    return createR2PresignedPutUrl({ objectKey, contentType });
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/products/template', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      { Name: 'Ankara Two-Piece Set', Price: 15500, Stock: 10, Category: 'Clothing', Description: 'Sizes S-XL available' },
      { Name: 'Birthday Bento Cake (Made to Order)', Price: 12000, Stock: 0, Category: 'Cakes', Description: '24h notice required' },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Venddly Catalog');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    reply.header('Content-Disposition', 'attachment; filename="venddly-catalog-template.xlsx"');
    return reply.send(buf);
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/products/bulk-import', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
    if (!access) return;

    const file = await request.file();
    if (!file) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Upload an .xlsx or .csv file.' } });

    const wb = XLSX.read(await file.toBuffer(), { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0] || ''];
    const rows = sheet ? (XLSX.utils.sheet_to_json(sheet) as Array<Record<string, unknown>>) : [];
    if (rows.length === 0) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Spreadsheet is empty.' } });

    const keys = Object.keys(rows[0] || {});
    const matchCol = (patterns: string[]) => keys.find((k) => patterns.some((p) => k.toLowerCase().includes(p))) ?? null;
    const nameCol = matchCol(['name', 'product', 'item', 'title']);
    const priceCol = matchCol(['price', 'cost', 'amount', 'naira']);
    const stockCol = matchCol(['stock', 'qty', 'quantity', 'units']);
    const descCol = matchCol(['desc', 'detail', 'note', 'info']);
    const catCol = matchCol(['cat', 'type', 'group']);

    const failedRows: Array<{ row: number; reason: string }> = [];
    let addedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      const name = nameCol ? String(r[nameCol] ?? '').trim() : '';
      const rawPrice = priceCol ? Number(String(r[priceCol] ?? '0').replace(/[^\d.]/g, '')) : 0;
      if (!name) {
        failedRows.push({ row: i + 2, reason: 'Missing product name' });
        continue;
      }
      const created = await prisma.product.create({
        data: {
          storeId: request.params.storeId,
          name,
          priceKobo: Math.round(Math.max(0, rawPrice) * 100),
          stock: stockCol ? Math.max(0, Math.floor(Number(r[stockCol] ?? 0))) : 0,
          description: descCol ? String(r[descCol] ?? '').trim() || null : null,
          category: catCol ? String(r[catCol] ?? '').trim() || null : null,
        },
      });
      await embedProductQueue.add(`embed:${created.id}`, { productId: created.id, storeId: request.params.storeId }).catch(() => {});
      addedCount++;
    }

    return { addedCount, failedRows };
  });

  // Delivery Zones
  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/delivery-zones', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;
    const items = await prisma.deliveryZone.findMany({ where: { storeId: request.params.storeId }, orderBy: { name: 'asc' } });
    return { items };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/delivery-zones', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const parsed = deliveryZoneSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid delivery zone.' } });
    const zone = await prisma.deliveryZone.create({ data: { ...parsed.data, storeId: request.params.storeId } });
    return reply.status(201).send({ zone });
  });

  app.patch<{ Params: { storeId: string; zoneId: string } }>(
    '/api/v1/stores/:storeId/delivery-zones/:zoneId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const parsed = deliveryZoneSchema.partial().safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid delivery zone update.' } });
      }

      const existing = await prisma.deliveryZone.findFirst({
        where: { id: request.params.zoneId, storeId: request.params.storeId },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Delivery zone not found.' } });

      const zone = await prisma.deliveryZone.update({
        where: { id: existing.id },
        data: parsed.data,
      });
      return { zone };
    },
  );

  app.delete<{ Params: { storeId: string; zoneId: string } }>(
    '/api/v1/stores/:storeId/delivery-zones/:zoneId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;
      await prisma.deliveryZone.deleteMany({ where: { id: request.params.zoneId, storeId: request.params.storeId } });
      return { ok: true };
    },
  );

  // AI Rules (merchant corrections & FAQs)
  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/ai-rules', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const items = await prisma.aiRule.findMany({ where: { storeId: request.params.storeId }, orderBy: { createdAt: 'desc' } });
    return { items };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/ai-rules', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
    if (!access) return;
    const parsed = aiRuleSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid AI rule.' } });
    const rule = await prisma.aiRule.create({ data: { ...parsed.data, storeId: request.params.storeId } });
    return reply.status(201).send({ rule });
  });

  app.delete<{ Params: { storeId: string; ruleId: string } }>(
    '/api/v1/stores/:storeId/ai-rules/:ruleId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;
      await prisma.aiRule.deleteMany({ where: { id: request.params.ruleId, storeId: request.params.storeId } });
      return { ok: true };
    },
  );

  // Proof Documents for regulated product categories (request #40 A2)
  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/proofs/upload-url', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
    if (!access) return;

    const { contentType, sizeBytes } = (request.body ?? {}) as { contentType?: string; sizeBytes?: number };
    const ext = contentType ? ALLOWED_PROOF_MIME_TYPES.get(contentType) : undefined;
    if (!ext) {
      return reply.status(400).send({ error: { code: 'INVALID_UPLOAD', message: 'Only JPEG, PNG, WebP, or PDF proof files are supported.' } });
    }
    if (!Number.isFinite(sizeBytes) || !sizeBytes || sizeBytes <= 0 || sizeBytes > 10 * 1024 * 1024) {
      return reply.status(400).send({ error: { code: 'INVALID_UPLOAD', message: 'Proof file must be between 1 byte and 10 MB.' } });
    }

    const objectKey = `stores/${request.params.storeId}/proofs/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    return createR2PresignedPutUrl({ objectKey, contentType: contentType! });
  });

  app.get<{ Params: { storeId: string }; Querystring: { productId?: string; status?: string } }>(
    '/api/v1/stores/:storeId/proofs',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId);
      if (!access) return;

      const items = await prisma.proofDocument.findMany({
        where: {
          storeId: request.params.storeId,
          ...(request.query.productId ? { productId: request.query.productId } : {}),
          ...(request.query.status ? { status: request.query.status } : {}),
        },
        orderBy: { createdAt: 'desc' },
      });
      return { items: items.map(serializeProof) };
    },
  );

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/proofs', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
    if (!access) return;

    const parsed = createProofDocumentSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid proof document details.', fieldErrors: parsed.error.flatten().fieldErrors },
      });
    }

    if (parsed.data.productId) {
      const ownsProduct = await prisma.product.findFirst({
        where: { id: parsed.data.productId, storeId: request.params.storeId, deletedAt: null },
        select: { id: true },
      });
      if (!ownsProduct) {
        return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found in this store.' } });
      }
    }

    const proof = await prisma.proofDocument.create({
      data: {
        storeId: request.params.storeId,
        productId: parsed.data.productId ?? null,
        type: parsed.data.type,
        number: parsed.data.number ?? null,
        fileUrl: parsed.data.fileUrl,
        issuedAt: parsed.data.issuedAt ? new Date(parsed.data.issuedAt) : null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        status: 'AWAITING_REVIEW',
      },
    });
    return reply.status(201).send({ proof: serializeProof(proof) });
  });

  app.delete<{ Params: { storeId: string; proofId: string } }>(
    '/api/v1/stores/:storeId/proofs/:proofId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
      if (!access) return;

      const existing = await prisma.proofDocument.findFirst({
        where: { id: request.params.proofId, storeId: request.params.storeId },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Proof document not found.' } });
      if (existing.status !== 'AWAITING_REVIEW' && existing.status !== 'PENDING') {
        return reply.status(409).send({
          error: { code: 'PROOF_NOT_PENDING', message: 'Only unreviewed proof documents can be deleted.' },
        });
      }

      await prisma.proofDocument.delete({ where: { id: existing.id } });
      return { ok: true };
    },
  );

  // Admin proof review queue (request #40 A4)
  app.get<{ Querystring: { status?: string } }>('/api/v1/admin/proofs', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const status = request.query.status || 'AWAITING_REVIEW';
    const items = await prisma.proofDocument.findMany({
      where: status === 'ALL' ? {} : { status },
      include: {
        store: { select: { id: true, name: true } },
        product: { select: { id: true, name: true, categoryId: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
    return {
      items: items.map((p) => ({
        ...serializeProof(p),
        storeName: p.store.name,
        productName: p.product?.name ?? null,
        productCategoryId: p.product?.categoryId ?? null,
      })),
    };
  });

  app.patch<{ Params: { proofId: string } }>('/api/v1/admin/proofs/:proofId', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const parsed = reviewProofDocumentSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid review decision.' } });
    }

    const existing = await prisma.proofDocument.findUnique({ where: { id: request.params.proofId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Proof document not found.' } });

    const updated = await prisma.proofDocument.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        reviewerNote: parsed.data.reviewerNote ?? null,
        ...(parsed.data.expiresAt !== undefined
          ? { expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null }
          : {}),
        reviewedBy: admin.actorId,
        reviewedAt: new Date(),
      },
    });

    const proofLabel = getProofTypeLabel(updated.type);
    const isVerified = parsed.data.status === 'VERIFIED_FOR_LISTING';
    await prisma.notification.create({
      data: {
        storeId: updated.storeId,
        type: 'PROOF_REVIEWED',
        title: isVerified ? 'Your document was verified for listing' : 'We could not verify your document',
        body: isVerified
          ? `Your ${proofLabel} was verified for listing. Covered products can now be offered by the AI.`
          : `We could not verify your ${proofLabel}.${parsed.data.reviewerNote ? ` Reason: ${parsed.data.reviewerNote}` : ''}`,
        dataJson: { proofId: updated.id, productId: updated.productId, status: updated.status },
      },
    });

    await logAdminAction({
      actor: admin,
      action: isVerified ? 'PROOF_VERIFIED_FOR_LISTING' : 'PROOF_REJECTED',
      targetType: 'PROOF_DOCUMENT',
      targetId: updated.id,
      storeId: updated.storeId,
      reason: parsed.data.reviewerNote ?? null,
      details: { type: updated.type, expiresAt: updated.expiresAt },
    });

    return { proof: serializeProof(updated) };
  });
}
