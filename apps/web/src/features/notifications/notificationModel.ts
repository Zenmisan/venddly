/** Where tapping a notification goes. dataJson is untyped JSON from the server. */
export function notificationLink(type: string, data: unknown): string | null {
  const d = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const id = (k: string) => (typeof d[k] === 'string' && d[k] ? encodeURIComponent(d[k] as string) : null);
  switch (type) {
    case 'HANDOFF':
    case 'REFUND_REQUEST':
      return id('conversationId') ? `/app/inbox/${id('conversationId')}` : '/app/inbox';
    case 'NEW_ORDER':
    case 'ORDER_APPROVAL':
    case 'ORDER_PAID':
      return id('orderId') ? `/app/orders/${id('orderId')}` : '/app/orders';
    case 'DISPUTE':
      return id('orderId') && id('disputeId') ? `/app/orders/${id('orderId')}/disputes/${id('disputeId')}` : '/app/orders';
    case 'LOW_STOCK':
      return id('productId') ? `/app/catalog/${id('productId')}` : '/app/catalog';
    case 'CREDIT_EXPIRY':
    case 'LOW_CREDITS':
    case 'AI_OFF':
    case 'HEADROOM':
      return '/app/plan';
    case 'SUBSCRIPTION_RENEWAL':
      return '/app/plan/renewal';
    case 'WHATSAPP_DISCONNECTED':
      return '/app/settings/whatsapp';
    case 'PAYOUT':
    case 'SETTLEMENT':
      return '/app/money';
    default:
      return null;
  }
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function groupByDay<T extends { createdAt: string }>(items: T[], now = new Date()) {
  const today = startOfDay(now);
  const yesterday = today - 86_400_000;
  const groups: Array<{ label: 'Today' | 'Yesterday' | 'Earlier'; items: T[] }> = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Earlier', items: [] },
  ];
  for (const it of [...items].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))) {
    const t = Date.parse(it.createdAt);
    groups[t >= today ? 0 : t >= yesterday ? 1 : 2]!.items.push(it);
  }
  return groups.filter((g) => g.items.length);
}
