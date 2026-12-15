import { expireTrialIfNeeded, prisma } from '@venddly/db';
import {
  formatNairaFromKobo,
  resolveUsageAllocation,
  type InsightsMetricDto,
  type InsightsPeriod,
  type InsightsResponse,
  type InsightsSignalDto,
  type InsightsTopProductDto,
} from '@venddly/shared';
import { LLMRouter, type LLMMessage } from './llmRouter';

const PAID_STATUSES = ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;

export function toDateKeyInTz(date: Date, timeZone = 'Africa/Lagos'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function computeChangePct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Founder-approved rule (#25a): Merchant advisor/insights Q&A consumes 1 AI usage unit
 * following the exact locked order: Plan allowance -> Credits -> Headroom -> Blocked.
 */
export async function consumeMerchantAiUnit(
  storeId: string,
): Promise<{ allowed: true } | { allowed: false; message: string }> {
  const now = new Date();
  const [rawSub, creditAgg] = await Promise.all([
    prisma.subscription.findUnique({ where: { storeId } }),
    prisma.creditLedgerEntry.aggregate({
      where: { storeId, remainingCredits: { gt: 0 }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      _sum: { remainingCredits: true },
    }),
  ]);
  const { subscription: sub } = await expireTrialIfNeeded(rawSub, now);

  const availableCredits = creditAgg._sum.remainingCredits ?? 0;
  const alloc = resolveUsageAllocation({
    tier: sub?.tier ?? 'FREE',
    monthlyAllowanceUsed: sub?.monthlyAllowanceUsed ?? 0,
    borrowedHeadroomUsed: sub?.borrowedHeadroomUsed ?? 0,
    availableCredits,
  });

  if (!alloc.allowAiReply) {
    return {
      allowed: false,
      message: 'You are out of AI allowance and credits. Top up credits or upgrade your plan to ask the advisor.',
    };
  }

  if (alloc.source === 'PLAN_ALLOWANCE' && sub) {
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { monthlyAllowanceUsed: { increment: 1 } },
    });
  } else if (alloc.source === 'HEADROOM' && sub) {
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { borrowedHeadroomUsed: { increment: 1 } },
    });
  } else if (alloc.source === 'CREDITS') {
    const oldest = await prisma.creditLedgerEntry.findFirst({
      where: { storeId, remainingCredits: { gt: 0 }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
    });
    if (oldest) {
      await prisma.creditLedgerEntry.update({
        where: { id: oldest.id },
        data: { remainingCredits: { decrement: 1 } },
      });
    }
  }

  return { allowed: true };
}

export async function buildStoreSnapshot(storeId: string) {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [store, todayPaid, yesterdayPaid, pendingCount, products, newCustomers7d, paidItems7d] =
    await Promise.all([
      prisma.store.findUniqueOrThrow({ where: { id: storeId }, select: { name: true, aiName: true } }),
      prisma.order.aggregate({
        where: { storeId, status: { in: [...PAID_STATUSES] }, paidAt: { gte: todayStart } },
        _sum: { totalKobo: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: {
          storeId,
          status: { in: [...PAID_STATUSES] },
          paidAt: { gte: yesterdayStart, lt: todayStart },
        },
        _sum: { totalKobo: true },
        _count: { id: true },
      }),
      prisma.order.count({ where: { storeId, status: 'PENDING_PAYMENT' } }),
      prisma.product.findMany({
        where: { storeId, isActive: true, deletedAt: null, isMadeToOrder: false },
        select: { id: true, name: true, stock: true, reservedStock: true, lowStockThreshold: true },
      }),
      prisma.customer.count({ where: { storeId, createdAt: { gte: sevenDaysAgo } } }),
      prisma.orderItem.findMany({
        where: {
          order: { storeId, status: { in: [...PAID_STATUSES] }, paidAt: { gte: sevenDaysAgo } },
        },
        select: { productId: true, name: true, quantity: true, priceKobo: true },
      }),
    ]);

  const lowStock = products
    .filter((p) => Math.max(0, p.stock - p.reservedStock) <= p.lowStockThreshold)
    .slice(0, 10)
    .map((p) => ({ name: p.name, available: Math.max(0, p.stock - p.reservedStock) }));

  const productTotals = new Map<string, { name: string; unitsSold: number; salesKobo: number }>();
  for (const item of paidItems7d) {
    const prev = productTotals.get(item.productId) ?? { name: item.name, unitsSold: 0, salesKobo: 0 };
    prev.unitsSold += item.quantity;
    prev.salesKobo += item.priceKobo * item.quantity;
    productTotals.set(item.productId, prev);
  }
  const topProducts = [...productTotals.entries()]
    .map(([productId, v]) => ({ productId, ...v }))
    .sort((a, b) => b.salesKobo - a.salesKobo)
    .slice(0, 5);

  return {
    storeName: store.name,
    todaySalesKobo: todayPaid._sum.totalKobo ?? 0,
    todayOrdersCount: todayPaid._count.id ?? 0,
    yesterdaySalesKobo: yesterdayPaid._sum.totalKobo ?? 0,
    yesterdayOrdersCount: yesterdayPaid._count.id ?? 0,
    pendingOrdersCount: pendingCount,
    lowStock,
    newCustomers7d,
    topProducts,
  };
}

/**
 * Generates and persists today's AdvisorBriefing row for a store (idempotent per day).
 */
export async function generateDailyBriefing(storeId: string): Promise<{ summary: string; createdAt: string } | null> {
  const todayKey = new Date();
  todayKey.setUTCHours(0, 0, 0, 0);

  const existing = await prisma.advisorBriefing.findUnique({
    where: { storeId_date: { storeId, date: todayKey } },
  });
  if (existing) {
    return { summary: existing.briefingText, createdAt: existing.generatedAt.toISOString() };
  }

  const snapshot = await buildStoreSnapshot(storeId);
  const fallbackSummary = [
    `Yesterday: ${formatNairaFromKobo(snapshot.yesterdaySalesKobo)} across ${snapshot.yesterdayOrdersCount} paid order${snapshot.yesterdayOrdersCount === 1 ? '' : 's'}.`,
    snapshot.pendingOrdersCount > 0 ? `${snapshot.pendingOrdersCount} order${snapshot.pendingOrdersCount === 1 ? '' : 's'} awaiting payment.` : '',
    snapshot.lowStock.length > 0 ? `${snapshot.lowStock.length} product${snapshot.lowStock.length === 1 ? '' : 's'} running low on stock.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const llm = await LLMRouter.generate({
    systemPrompt:
      'You are Zinc, Venddly business advisor. Write a crisp 2-3 sentence morning briefing strictly from the JSON snapshot. Format money in Naira (₦). Never invent numbers. No em-dashes.',
    messages: [{ role: 'user', content: `Store snapshot JSON:\n${JSON.stringify(snapshot)}` }],
    timeoutMs: 10_000,
  });

  const briefingText = llm?.content?.trim() || fallbackSummary;
  const saved = await prisma.advisorBriefing.create({
    data: {
      storeId,
      date: todayKey,
      briefingText,
      dataSnapshot: snapshot,
    },
  });

  return { summary: saved.briefingText, createdAt: saved.generatedAt.toISOString() };
}

export async function computeStoreInsights(
  storeId: string,
  period: InsightsPeriod,
): Promise<InsightsResponse> {
  const days = period === '30d' ? 30 : 7;
  const now = new Date();
  const windowStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const prevStart = new Date(windowStart.getTime() - days * 24 * 60 * 60 * 1000);

  const [paidOrders, prevPaidAgg, awaitingAgg, abandonedCount, products, paidItems] = await Promise.all([
    prisma.order.findMany({
      where: { storeId, status: { in: [...PAID_STATUSES] }, paidAt: { gte: windowStart } },
      select: { totalKobo: true, paidAt: true },
    }),
    prisma.order.aggregate({
      where: { storeId, status: { in: [...PAID_STATUSES] }, paidAt: { gte: prevStart, lt: windowStart } },
      _sum: { totalKobo: true },
    }),
    prisma.order.aggregate({
      where: { storeId, status: 'PENDING_PAYMENT' },
      _sum: { totalKobo: true },
      _count: { id: true },
    }),
    prisma.order.count({
      where: { storeId, status: 'CANCELED', paidAt: null, createdAt: { gte: windowStart } },
    }),
    prisma.product.findMany({
      where: { storeId, isActive: true, deletedAt: null, isMadeToOrder: false },
      select: { id: true, name: true, stock: true, reservedStock: true, lowStockThreshold: true },
    }),
    prisma.orderItem.findMany({
      where: { order: { storeId, status: { in: [...PAID_STATUSES] }, paidAt: { gte: windowStart } } },
      select: { productId: true, name: true, quantity: true, priceKobo: true },
    }),
  ]);

  const currentSalesKobo = paidOrders.reduce((sum, o) => sum + o.totalKobo, 0);
  const prevSalesKobo = prevPaidAgg._sum.totalKobo ?? 0;
  const salesChangePct = computeChangePct(currentSalesKobo, prevSalesKobo);

  const awaitingKobo = awaitingAgg._sum.totalKobo ?? 0;
  const lowStockProducts = products.filter(
    (p) => Math.max(0, p.stock - p.reservedStock) <= p.lowStockThreshold,
  );

  // Best day in store timezone (Africa/Lagos)
  const dayTotals = new Map<string, number>();
  for (const o of paidOrders) {
    if (!o.paidAt) continue;
    const key = toDateKeyInTz(o.paidAt);
    dayTotals.set(key, (dayTotals.get(key) ?? 0) + o.totalKobo);
  }
  let bestDay: { date: string; salesKobo: number } | null = null;
  for (const [date, salesKobo] of dayTotals.entries()) {
    if (!bestDay || salesKobo > bestDay.salesKobo) {
      bestDay = { date, salesKobo };
    }
  }

  // Top products
  const prodMap = new Map<string, InsightsTopProductDto>();
  for (const item of paidItems) {
    const existing = prodMap.get(item.productId) ?? {
      productId: item.productId,
      name: item.name,
      unitsSold: 0,
      salesKobo: 0,
    };
    existing.unitsSold += item.quantity;
    existing.salesKobo += item.priceKobo * item.quantity;
    prodMap.set(item.productId, existing);
  }
  const topProducts = [...prodMap.values()].sort((a, b) => b.salesKobo - a.salesKobo).slice(0, 5);

  const metrics: InsightsMetricDto[] = [
    {
      key: 'sales',
      label: `Paid sales (${period})`,
      valueKobo: currentSalesKobo,
      changePct: salesChangePct,
      tone: salesChangePct !== null && salesChangePct < 0 ? 'warning' : currentSalesKobo > 0 ? 'positive' : 'neutral',
    },
    {
      key: 'awaiting_payment',
      label: 'Awaiting payment',
      valueKobo: awaitingKobo,
      changePct: null,
      tone: awaitingKobo > 0 ? 'warning' : 'neutral',
    },
    {
      key: 'abandoned_checkouts',
      label: 'Abandoned checkouts',
      valueCount: abandonedCount,
      changePct: null,
      tone: abandonedCount >= 3 ? 'warning' : 'neutral',
    },
    {
      key: 'low_stock',
      label: 'Low stock items',
      valueCount: lowStockProducts.length,
      changePct: null,
      tone: lowStockProducts.length > 0 ? 'warning' : 'neutral',
    },
  ];

  const signals: InsightsSignalDto[] = [];
  const recommendations: string[] = [];

  if (salesChangePct !== null && salesChangePct >= 15) {
    signals.push({
      title: `Sales up ${salesChangePct}%`,
      description: `Paid sales grew to ${formatNairaFromKobo(currentSalesKobo)} compared to the previous ${days} days.`,
      tone: 'positive',
    });
  } else if (salesChangePct !== null && salesChangePct <= -15) {
    signals.push({
      title: `Sales down ${Math.abs(salesChangePct)}%`,
      description: `Paid sales dipped to ${formatNairaFromKobo(currentSalesKobo)} compared to the previous ${days} days.`,
      tone: 'warning',
    });
    recommendations.push('Review recent WhatsApp chats in Inbox to see if buyers had unanswered questions or price objections.');
  }

  if (awaitingKobo > 0) {
    signals.push({
      title: `${formatNairaFromKobo(awaitingKobo)} awaiting payment`,
      description: `${awaitingAgg._count.id} unpaid order${awaitingAgg._count.id === 1 ? '' : 's'} have open payment links.`,
      tone: 'warning',
    });
    recommendations.push('Open Orders -> To pay and use Resend payment link to recover pending checkouts.');
  }

  if (lowStockProducts.length > 0) {
    signals.push({
      title: `${lowStockProducts.length} product${lowStockProducts.length === 1 ? '' : 's'} low on stock`,
      description: lowStockProducts.slice(0, 3).map((p) => p.name).join(', '),
      tone: 'warning',
    });
    recommendations.push('Restock your low-stock products so the AI does not lose ready buyers.');
  }

  if (abandonedCount > 0) {
    recommendations.push('Check whether delivery fees or payment-link timing caused unpaid orders to expire.');
  }

  const hasData = currentSalesKobo > 0 || awaitingKobo > 0 || abandonedCount > 0 || lowStockProducts.length > 0;
  let narrative: string | null = null;
  if (hasData) {
    const parts: string[] = [];
    if (currentSalesKobo > 0) {
      parts.push(`You recorded ${formatNairaFromKobo(currentSalesKobo)} in paid sales over the last ${days} days.`);
    } else {
      parts.push(`No paid sales were recorded in the last ${days} days.`);
    }
    if (topProducts[0]) {
      parts.push(`${topProducts[0].name} led with ${topProducts[0].unitsSold} unit${topProducts[0].unitsSold === 1 ? '' : 's'} sold.`);
    }
    if (awaitingKobo > 0) {
      parts.push(`${formatNairaFromKobo(awaitingKobo)} is still awaiting payment.`);
    }
    narrative = parts.join(' ');
  }

  return {
    period,
    metrics,
    signals,
    recommendations,
    topProducts,
    bestDay,
    narrative,
  };
}

export async function askStoreAdvisor(params: {
  storeId: string;
  question: string;
  history?: LLMMessage[];
}): Promise<{ ok: true; answer: string } | { ok: false; code: 'OUT_OF_CREDITS'; message: string }> {
  const usage = await consumeMerchantAiUnit(params.storeId);
  if (!usage.allowed) {
    return { ok: false, code: 'OUT_OF_CREDITS', message: usage.message };
  }

  const [snapshot, insights7d] = await Promise.all([
    buildStoreSnapshot(params.storeId),
    computeStoreInsights(params.storeId, '7d'),
  ]);

  const llm = await LLMRouter.generate({
    systemPrompt: [
      `You are Zinc, the business advisor for "${snapshot.storeName}" on Venddly.`,
      `Answer strictly using the store data provided below. If a number is not in the data, say you do not have that data yet — never invent numbers.`,
      `Format all money in Naira (₦). Be concise, practical, and clear. No em-dashes.`,
      `Store snapshot: ${JSON.stringify(snapshot)}`,
      `7-day insights: ${JSON.stringify(insights7d)}`,
    ].join('\n'),
    messages: [...(params.history ?? []).slice(-6), { role: 'user', content: params.question }],
    timeoutMs: 12_000,
  });

  return {
    ok: true,
    answer:
      llm?.content?.trim() ||
      `Based on your store data: today's paid sales are ${formatNairaFromKobo(snapshot.todaySalesKobo)} and you have ${snapshot.pendingOrdersCount} pending order(s).`,
  };
}

export async function askStoreInsights(params: {
  storeId: string;
  period: InsightsPeriod;
  question: string;
}): Promise<{ ok: true; answer: string } | { ok: false; code: 'OUT_OF_CREDITS'; message: string }> {
  const usage = await consumeMerchantAiUnit(params.storeId);
  if (!usage.allowed) {
    return { ok: false, code: 'OUT_OF_CREDITS', message: usage.message };
  }

  const insights = await computeStoreInsights(params.storeId, params.period);

  const llm = await LLMRouter.generate({
    systemPrompt: [
      `You are Zinc, Venddly's Insights analyst. Answer the merchant's question strictly from the ${params.period} insights JSON below.`,
      `Never invent numbers. Format money in Naira (₦). Keep replies concise and actionable. No em-dashes.`,
      `Insights (${params.period}): ${JSON.stringify(insights)}`,
    ].join('\n'),
    messages: [{ role: 'user', content: params.question }],
    timeoutMs: 12_000,
  });

  return {
    ok: true,
    answer: llm?.content?.trim() || insights.narrative || 'There is not enough sales data in this period to answer that yet.',
  };
}
