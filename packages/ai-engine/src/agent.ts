import { prisma } from '@venddly/db';
import {
  CATEGORY_GRACE_PERIOD_ENDS_AT,
  evaluateProductSellability,
  evaluateStoreStageCaps,
  formatNairaFromKobo,
  getCategoryRule,
  type StoreRiskStage,
} from '@venddly/shared';
import { computeSplitTransaction, PaystackService } from '@venddly/payments';
import { LLMRouter, type LLMMessage, type LLMToolDefinition } from './llmRouter';
import { semanticSearchProductIds } from './embeddings';

const MAX_TOOL_ROUNDS = 3;

export interface AgentRunInput {
  storeId: string;
  customerId: string;
  conversationId: string;
  incomingText: string;
  recentMessages: LLMMessage[];
  rollingSummary?: string | null;
}

export interface AgentRunOutput {
  replyText: string;
  handoffTriggered: boolean;
  toolNamesUsed: string[];
}

const COMMERCE_TOOLS: LLMToolDefinition[] = [
  {
    name: 'searchCatalog',
    description: 'Search the store catalog and product variants by name, category, or description',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Product keyword or category' } },
      required: ['query'],
    },
  },
  {
    name: 'checkDelivery',
    description: 'Check delivery zones, fees, estimated times, and pickup options for an area',
    inputSchema: {
      type: 'object',
      properties: { area: { type: 'string', description: 'Delivery area or neighborhood' } },
      required: ['area'],
    },
  },
  {
    name: 'getStorePortfolio',
    description: 'Fetch proof-of-work gallery image URLs and external portfolio/Drive/website links',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'addToCart',
    description: 'Add a product (and optional variant) to the buyer cart',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string' },
        variantId: { type: 'string' },
        quantity: { type: 'integer', default: 1 },
      },
      required: ['productId'],
    },
  },
  {
    name: 'createCheckoutOrder',
    description: 'Create an order from the buyer cart, reserve stock for 30 minutes, check store risk caps, and generate a Paystack split payment link',
    inputSchema: {
      type: 'object',
      properties: {
        deliveryAddress: { type: 'string' },
        deliveryState: {
          type: 'string',
          description: 'Nigerian state for delivery (e.g. Lagos, Ogun, FCT). Required for in-state-only items such as livestock.',
        },
        deliveryZoneId: { type: 'string' },
        cancellationPolicyAgreed: { type: 'boolean', default: false },
        ageConfirmed: {
          type: 'boolean',
          default: false,
          description: 'Set true only after the buyer explicitly confirmed they are 18 or older for an age-restricted product',
        },
      },
      required: ['deliveryAddress'],
    },
  },
  {
    name: 'handoff',
    description: 'Pause AI and alert the store owner when the buyer asks for a human, refund, dispute, or custom discount',
    inputSchema: {
      type: 'object',
      properties: { reason: { type: 'string' } },
      required: ['reason'],
    },
  },
];

export class VenddlySalesAgent {
  static async run(input: AgentRunInput): Promise<AgentRunOutput> {
    const [store, aiRules] = await Promise.all([
      prisma.store.findUniqueOrThrow({ where: { id: input.storeId } }),
      prisma.aiRule.findMany({ where: { storeId: input.storeId, isActive: true }, take: 25 }),
    ]);

    const assistantName = store.aiName || `${store.name}'s Assistant`;
    const rulesBlock =
      aiRules.length > 0
        ? `\nStore-specific rules and past corrections (ALWAYS follow these):\n${aiRules
            .map((r) => `- [${r.triggerTopic}]: ${r.instruction}`)
            .join('\n')}`
        : '';

    const systemPrompt = [
      `You are "${assistantName}", the WhatsApp sales assistant for "${store.name}".`,
      store.category ? `Business category: ${store.category}.` : '',
      store.description ? `About the store: ${store.description}` : '',
      `Tone: ${store.aiTone}. Keep replies concise, warm, and WhatsApp-friendly. Understand Nigerian English and Pidgin naturally.`,
      `Currency: Always format prices in Naira (₦). Never invent prices, stock counts, or delivery fees — ALWAYS call tools first.`,
      `Payments: Customer payments go to ${store.name} via Paystack. Items are soft-reserved for 30 minutes.`,
      `Cancellation policy: If a product has a cancellation policy or deposit, show it clearly and get explicit buyer agreement before calling createCheckoutOrder.`,
      `Regulated goods & safety: Never offer or take orders for banned categories (tobacco, vapes, firearms/weapons, illegal/controlled/prescription medicines, protected wildlife, SIM cards, currency trading, adult sexual products). Strictly enforce any bannedVariants listed on a product (for example, never sell alcohol sachets or bottles under 200 ml). Never repeat or make cure, treatment, or medical claims for herbal medicines, supplements, or cosmetics. If a product has ageMin 18, ask the buyer to confirm they are 18 or older BEFORE calling createCheckoutOrder, and pass ageConfirmed: true only after they confirm. If a product has inStateOnly true (such as livestock), ask which Nigerian state the buyer wants delivery to and pass deliveryState; livestock can only be delivered within ${store.state || "the seller's own state"} because interstate movement requires a consignment veterinary movement permit.`,
      `Privacy: If a buyer asks how their chat or order data is handled, share ${(process.env['WEB_APP_URL'] || 'https://venddly.web.app').replace(/\/$/, '')}/legal/buyer-privacy.`,
      `Escalation: If the buyer asks for a human, refund, dispute, or is frustrated, call handoff immediately.`,
      input.rollingSummary ? `Conversation summary: ${input.rollingSummary}` : '',
      rulesBlock,
    ]
      .filter(Boolean)
      .join('\n');

    const messages: LLMMessage[] = [...input.recentMessages, { role: 'user', content: input.incomingText }];
    const toolNamesUsed: string[] = [];
    let handoffTriggered = false;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const llmRes = await LLMRouter.generate({
        systemPrompt,
        messages,
        tools: COMMERCE_TOOLS,
      });

      if (!llmRes) {
        return {
          replyText: `Let me check with ${store.name} for you. One moment please.`,
          handoffTriggered: true,
          toolNamesUsed,
        };
      }

      if (!llmRes.toolCalls || llmRes.toolCalls.length === 0) {
        return {
          replyText: llmRes.content || `Let me check with ${store.name}. One moment.`,
          handoffTriggered,
          toolNamesUsed,
        };
      }

      const toolOutputs: string[] = [];
      for (const tc of llmRes.toolCalls) {
        toolNamesUsed.push(tc.name);
        if (tc.name === 'handoff') handoffTriggered = true;
        const result = await this.executeTool(tc.name, tc.input, input, store);
        toolOutputs.push(`[Tool ${tc.name} result]: ${JSON.stringify(result)}`);
      }

      if (llmRes.content?.trim()) {
        messages.push({ role: 'assistant', content: llmRes.content.trim() });
      }
      messages.push({
        role: 'user',
        content: `${toolOutputs.join('\n')}\nUse the tool results above to reply directly to the customer in plain text (do not mention tool names).`,
      });

      if (handoffTriggered) {
        return {
          replyText: `Let me check with ${store.name}. One moment.`,
          handoffTriggered: true,
          toolNamesUsed,
        };
      }
    }

    // Final synthesis turn (no tools allowed) so gathered tool results always produce a real reply
    if (toolNamesUsed.length > 0) {
      const finalRes = await LLMRouter.generate({
        systemPrompt,
        messages,
      });
      if (finalRes?.content?.trim()) {
        return {
          replyText: finalRes.content.trim(),
          handoffTriggered,
          toolNamesUsed,
        };
      }
    }

    // Deterministic anti-stuck safety net if synthesis also fails
    return {
      replyText: `Let me check with ${store.name} so you get the exact details. One moment.`,
      handoffTriggered: true,
      toolNamesUsed,
    };
  }

  private static async executeTool(
    name: string,
    args: Record<string, unknown>,
    ctx: AgentRunInput,
    store: {
      id: string;
      name: string;
      state: string | null;
      portfolioUrls: string[];
      paystackSubaccountCode: string | null;
      payoutVerified: boolean;
      riskStage: StoreRiskStage;
      platformCutBps: number;
      outstandingDebtKobo: number;
    },
  ): Promise<unknown> {
    switch (name) {
      case 'searchCatalog': {
        const query = String(args['query'] || '').trim();
        const terms = query
          .split(/\s+/)
          .map((t) => t.replace(/[^a-zA-Z0-9]/g, ''))
          .filter((t) => t.length >= 2);

        let products: Array<{
          id: string;
          name: string;
          categoryId: string | null;
          declarationAcceptedAt: Date | null;
          priceKobo: number;
          stock: number;
          reservedStock: number;
          isMadeToOrder: boolean;
          imageUrls: string[];
          cancellationPolicy: unknown;
          variants: Array<{ id: string; label: string; priceKobo: number; stock: number; reservedStock: number }>;
        }> = [];

        // 1. Semantic pgvector search first when a query is present
        if (query) {
          const semanticIds = await semanticSearchProductIds(ctx.storeId, query, 8);
          if (semanticIds.length > 0) {
            const matched = await prisma.product.findMany({
              where: { id: { in: semanticIds }, storeId: ctx.storeId, isActive: true, deletedAt: null },
              include: { variants: true },
            });
            const byId = new Map(matched.map((p) => [p.id, p]));
            products = semanticIds.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
          }
        }

        // 2. Keyword fallback (or full catalog browse when query is empty)
        if (products.length === 0) {
          products = await prisma.product.findMany({
            where: {
              storeId: ctx.storeId,
              isActive: true,
              deletedAt: null,
              ...(terms.length > 0
                ? {
                    OR: terms.flatMap((term) => [
                      { name: { contains: term, mode: 'insensitive' as const } },
                      { description: { contains: term, mode: 'insensitive' as const } },
                      { category: { contains: term, mode: 'insensitive' as const } },
                    ]),
                  }
                : {}),
            },
            include: { variants: true },
            take: 8,
          });
        }

        if (products.length === 0 && terms.length > 0) {
          products = await prisma.product.findMany({
            where: { storeId: ctx.storeId, isActive: true, deletedAt: null },
            include: { variants: true },
            take: 8,
          });
        }

        const storeProofs = await prisma.proofDocument.findMany({
          where: { storeId: ctx.storeId },
          select: { productId: true, type: true, status: true, expiresAt: true },
        });
        const now = new Date();
        const graceEndsAt = process.env['CATEGORY_GRACE_ENDS_AT'] || CATEGORY_GRACE_PERIOD_ENDS_AT;
        const sellableProducts = products.filter(
          (p) =>
            evaluateProductSellability(
              {
                productId: p.id,
                categoryId: p.categoryId,
                declarationAcceptedAt: p.declarationAcceptedAt,
                proofs: storeProofs,
              },
              now,
              graceEndsAt,
            ).sellable,
        );

        return sellableProducts.map((p) => {
          const rule = getCategoryRule(p.categoryId);
          return {
            id: p.id,
            name: p.name,
            price: formatNairaFromKobo(p.priceKobo),
            priceKobo: p.priceKobo,
            availableStock: p.isMadeToOrder ? 'Made to order' : Math.max(0, p.stock - p.reservedStock),
            imageUrls: p.imageUrls,
            cancellationPolicy: p.cancellationPolicy,
            ...(rule?.ageMin ? { ageMin: rule.ageMin } : {}),
            ...(rule?.inStateOnly ? { inStateOnly: true, allowedDeliveryState: store.state } : {}),
            ...(rule?.bannedVariants?.length ? { bannedVariants: rule.bannedVariants } : {}),
            variants: p.variants.map((v) => ({
              id: v.id,
              label: v.label,
              price: formatNairaFromKobo(v.priceKobo),
              availableStock: Math.max(0, v.stock - v.reservedStock),
            })),
          };
        });
      }

      case 'checkDelivery': {
        const area = String(args['area'] || '').trim();
        const zones = await prisma.deliveryZone.findMany({
          where: {
            storeId: ctx.storeId,
            ...(area ? { name: { contains: area, mode: 'insensitive' } } : {}),
          },
          take: 10,
        });
        return zones.map((z) => ({
          id: z.id,
          name: z.name,
          fee: formatNairaFromKobo(z.feeKobo),
          feeKobo: z.feeKobo,
          estimatedTimeText: z.estimatedTimeText,
          pickupAvailable: z.pickupAvailable,
        }));
      }

      case 'getStorePortfolio': {
        const sampleProducts = await prisma.product.findMany({
          where: { storeId: ctx.storeId, isActive: true, imageUrls: { isEmpty: false } },
          select: { name: true, imageUrls: true },
          take: 5,
        });
        return { portfolioUrls: store.portfolioUrls, sampleImages: sampleProducts };
      }

      case 'addToCart': {
        const productId = String(args['productId'] || '');
        const variantId = args['variantId'] ? String(args['variantId']) : undefined;
        const quantity = Math.max(1, Number(args['quantity'] || 1));

        const product = await prisma.product.findFirst({ where: { id: productId, storeId: ctx.storeId, isActive: true, deletedAt: null } });
        if (!product) return { error: 'Product not found in this store' };

        const proofs = await prisma.proofDocument.findMany({
          where: { storeId: ctx.storeId, OR: [{ productId: null }, { productId: product.id }] },
          select: { productId: true, type: true, status: true, expiresAt: true },
        });
        const graceEndsAt = process.env['CATEGORY_GRACE_ENDS_AT'] || CATEGORY_GRACE_PERIOD_ENDS_AT;
        const check = evaluateProductSellability(
          {
            productId: product.id,
            categoryId: product.categoryId,
            declarationAcceptedAt: product.declarationAcceptedAt,
            proofs,
          },
          new Date(),
          graceEndsAt,
        );
        if (!check.sellable) {
          return { error: 'This product is not currently eligible for sale.' };
        }

        const cart = await prisma.cart.upsert({
          where: { customerId: ctx.customerId },
          update: {},
          create: { customerId: ctx.customerId },
        });

        await prisma.cartItem.create({
          data: { cartId: cart.id, productId: product.id, variantId: variantId ?? null, quantity },
        });
        return { ok: true, added: product.name, quantity };
      }

      case 'createCheckoutOrder': {
        const cart = await prisma.cart.findUnique({
          where: { customerId: ctx.customerId },
          include: { items: { include: { product: true, variant: true } } },
        });
        if (!cart || cart.items.length === 0) return { error: 'Cart is empty' };
        if (!store.payoutVerified || !store.paystackSubaccountCode) {
          return { error: 'Store payout bank is not configured yet; hand off to merchant.' };
        }

        const proofs = await prisma.proofDocument.findMany({
          where: { storeId: ctx.storeId },
          select: { productId: true, type: true, status: true, expiresAt: true },
        });
        const now = new Date();
        const graceEndsAt = process.env['CATEGORY_GRACE_ENDS_AT'] || CATEGORY_GRACE_PERIOD_ENDS_AT;
        let requiresAge18 = false;
        let requiresInState = false;
        for (const item of cart.items) {
          const check = evaluateProductSellability(
            {
              productId: item.product.id,
              categoryId: item.product.categoryId,
              declarationAcceptedAt: item.product.declarationAcceptedAt,
              proofs,
            },
            now,
            graceEndsAt,
          );
          if (!check.sellable) {
            return { error: `${item.product.name} is not currently eligible for sale.` };
          }
          const itemRule = getCategoryRule(item.product.categoryId);
          if (itemRule?.ageMin === 18) {
            requiresAge18 = true;
          }
          if (itemRule?.inStateOnly) {
            requiresInState = true;
          }
        }
        if (requiresInState) {
          const storeState = store.state?.trim().toLowerCase();
          const deliveryState = String(args['deliveryState'] || '').trim().toLowerCase();
          if (!storeState) {
            return {
              error:
                'Livestock delivery requires the store to set its operating state first. Please hand off to the store owner.',
            };
          }
          if (!deliveryState) {
            return {
              needsDeliveryState: true,
              error: `Live livestock and poultry can only be delivered within ${store.state}. Ask the buyer which state they want delivery to before creating the order.`,
            };
          }
          if (deliveryState !== storeState) {
            return {
              inStateOnlyBlocked: true,
              error: `Live livestock and poultry can only be delivered within ${store.state} right now, because interstate movement requires a consignment veterinary movement permit.`,
            };
          }
        }
        if (requiresAge18 && args['ageConfirmed'] !== true) {
          return {
            needsAgeConfirmation: true,
            error: 'This order contains an 18+ age-restricted item. Ask the buyer to confirm they are 18 or older before creating the order.',
          };
        }

        const deliveryAddress = String(args['deliveryAddress'] || '');
        const zone = args['deliveryZoneId']
          ? await prisma.deliveryZone.findFirst({ where: { id: String(args['deliveryZoneId']), storeId: ctx.storeId } })
          : null;
        const deliveryFeeKobo = zone?.feeKobo ?? 0;

        let subtotalKobo = 0;
        let maxItemPriceKobo = 0;
        for (const item of cart.items) {
          const unit = item.variant?.priceKobo ?? item.product.priceKobo;
          subtotalKobo += unit * item.quantity;
          if (unit > maxItemPriceKobo) maxItemPriceKobo = unit;
        }
        const totalKobo = subtotalKobo + deliveryFeeKobo;

        // 3-Stage New-Store Risk Cap check
        const openAgg = await prisma.order.aggregate({
          where: { storeId: ctx.storeId, status: { in: ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'OUT_FOR_DELIVERY'] } },
          _sum: { totalKobo: true },
        });
        const capCheck = evaluateStoreStageCaps({
          stage: store.riskStage,
          currentOpenOrdersKobo: openAgg._sum.totalKobo ?? 0,
          newOrderTotalKobo: totalKobo,
          maxItemPriceKobo,
        });

        const orderNumber = `VND-${Date.now().toString(36).toUpperCase()}`;
        const split = computeSplitTransaction({
          orderTotalKobo: totalKobo,
          platformCutBps: store.platformCutBps,
          outstandingDebtKobo: store.outstandingDebtKobo,
        });

        const order = await prisma.order.create({
          data: {
            orderNumber,
            storeId: ctx.storeId,
            customerId: ctx.customerId,
            status: capCheck.requiresApproval ? 'PENDING_APPROVAL' : 'PENDING_PAYMENT',
            requiresApproval: capCheck.requiresApproval,
            approvalReason: capCheck.reason ?? null,
            subtotalKobo,
            deliveryFeeKobo,
            totalKobo,
            platformCutKobo: split.platformCutKobo,
            merchantShareKobo: split.merchantShareKobo,
            paystackFeeKobo: split.estimatedPaystackFeeKobo,
            debtRecoveryKobo: split.debtRecoveryKobo,
            deliveryAddress,
            cancellationAgreedAt: args['cancellationPolicyAgreed'] ? new Date() : null,
            ageConfirmedAt: requiresAge18 && args['ageConfirmed'] === true ? new Date() : null,
            items: {
              create: cart.items.map((i) => ({
                productId: i.productId,
                variantId: i.variantId,
                name: i.variant ? `${i.product.name} (${i.variant.label})` : i.product.name,
                quantity: i.quantity,
                priceKobo: i.variant?.priceKobo ?? i.product.priceKobo,
              })),
            },
            reservation: {
              create: { expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
            },
          },
        });

        if (capCheck.requiresApproval) {
          return {
            status: 'PENDING_APPROVAL',
            orderNumber: order.orderNumber,
            message: 'This order is above the store single-payment limit and has been sent to the store owner for quick approval.',
          };
        }

        const paystack = await PaystackService.initializeSplitCheckout({
          email: `buyer-${ctx.customerId.slice(0, 8)}@buyers.venddly.app`,
          amountKobo: totalKobo,
          reference: order.orderNumber,
          subaccountCode: store.paystackSubaccountCode,
          transactionChargeKobo: split.totalVenddlyChargeKobo,
          metadata: { orderId: order.id, storeId: ctx.storeId, debtRecoveryKobo: split.debtRecoveryKobo },
        });

        await prisma.order.update({
          where: { id: order.id },
          data: { paystackReference: paystack.reference, paymentLink: paystack.authorizationUrl },
        });

        await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

        return {
          status: 'PENDING_PAYMENT',
          orderNumber: order.orderNumber,
          total: formatNairaFromKobo(totalKobo),
          paymentLink: paystack.authorizationUrl,
          reservedMinutes: 30,
        };
      }

      case 'handoff':
        return { handoff: true, reason: String(args['reason'] || 'Customer requested human assistance') };

      default:
        return { error: `Unknown tool: ${name}` };
    }
  }
}
