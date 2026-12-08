import type { FastifyInstance } from 'fastify';
import * as XLSX from 'xlsx';
import { prisma } from '@venddly/db';
import { getCatalogIndexStats } from '@venddly/ai-engine';
import { embedProductQueue } from '@venddly/workers';
import { adjustStockSchema, aiRuleSchema, createProductSchema, deliveryZoneSchema } from '@venddly/shared';
import { createR2PresignedPutUrl, validateUploadRequest } from '../lib/r2';
import { requireStoreRole } from '../middleware/auth';

export async function registerCatalogRoutes(app: FastifyInstance) {
  app.get<{
    Params: { storeId: string };
    Querystring: { q?: string; category?: string; includeHidden?: string; cursor?: string; limit?: string };
  }>(
    '/api/v1/stores/:storeId/products',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId);
      if (!access) return;

      const limit = Math.min(100, Math.max(1, Number(request.query.limit || 25)));
      const q = request.query.q?.trim();
      const includeHidden = request.query.includeHidden === 'true';
      const [items, indexStats] = await Promise.all([
        prisma.product.findMany({
          where: {
            storeId: request.params.storeId,
            deletedAt: null,
            ...(includeHidden ? {} : { isActive: true }),
            ...(request.query.category ? { category: request.query.category } : {}),
            ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] } : {}),
          },
          include: { variants: true },
          orderBy: { createdAt: 'desc' },
          take: limit + 1,
          ...(request.query.cursor ? { cursor: { id: request.query.cursor }, skip: 1 } : {}),
        }),
        getCatalogIndexStats(request.params.storeId),
      ]);

      const hasMore = items.length > limit;
      const sliced = hasMore ? items.slice(0, limit) : items;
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

      const product = await prisma.product.findFirst({
        where: { id: request.params.productId, storeId: request.params.storeId, deletedAt: null },
        include: { variants: true },
      });
      if (!product) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found.' } });
      return { product };
    },
  );

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/products', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'INVENTORY_MANAGER']);
    if (!access) return;

    const parsed = createProductSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid product details.', fieldErrors: parsed.error.flatten().fieldErrors } });
    }

    const { variants, cancellationPolicy, ...rest } = parsed.data;
    const product = await prisma.product.create({
      data: {
        ...rest,
        storeId: request.params.storeId,
        ...(cancellationPolicy ? { cancellationPolicy } : {}),
        variants: { create: variants.map(({ id: _id, ...v }) => v) },
      },
      include: { variants: true },
    });
    await embedProductQueue.add(`embed:${product.id}`, { productId: product.id, storeId: request.params.storeId }).catch(() => {});
    return reply.status(201).send({ product });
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

      const { variants, ...rest } = parsed.data;
      const product = await prisma.$transaction(async (tx) => {
        if (variants !== undefined) {
          await tx.productVariant.deleteMany({ where: { productId: existing.id } });
        }
        return tx.product.update({
          where: { id: existing.id },
          data: {
            ...rest,
            ...(variants !== undefined ? { variants: { create: variants.map(({ id: _id, ...v }) => v) } } : {}),
          },
          include: { variants: true },
        });
      });
      await embedProductQueue.add(`embed:${product.id}`, { productId: product.id, storeId: request.params.storeId }).catch(() => {});
      return { product };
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
}
