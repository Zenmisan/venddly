import type { CancellationFeeCategory } from '@venddly/shared';
import type { BadgeTone } from '../../components/ui/Badge';

interface StockInput {
  stock: number;
  reservedStock: number;
  lowStockThreshold: number;
  isMadeToOrder: boolean;
  isActive?: boolean;
  variants: Array<{ stock: number; reservedStock: number }>;
}

/** Catalog list badges (Figma 27:1621 web, 27:2276 phone). */
export function stockView(p: StockInput): { status: string; tone: BadgeTone; left: string; inventory: string } {
  const rows = p.variants.length > 0 ? p.variants : [p];
  const total = rows.reduce((s, r) => s + r.stock, 0);
  const free = rows.reduce((s, r) => s + Math.max(0, r.stock - r.reservedStock), 0);
  if (p.isActive === false) return { status: 'Hidden', tone: 'neutral', left: 'Hidden', inventory: `${total} in stock` };
  if (p.isMadeToOrder) return { status: 'Active', tone: 'success', left: 'Made to order', inventory: 'Made to order' };
  const inventory = `${total} in stock`;
  if (free <= 0) return { status: 'Sold out', tone: 'danger', left: 'Sold out', inventory };
  if (free <= p.lowStockThreshold) return { status: 'Low stock', tone: 'warning', left: `${free} left`, inventory };
  return { status: 'Active', tone: 'success', left: `${free} left`, inventory };
}

export function nairaToKobo(text: string): number | null {
  const clean = text.replace(/[₦,\s]/g, '');
  if (!clean || !/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export function validateProduct(v: { name: string; price: string; stock: string }): Partial<Record<'name' | 'price' | 'stock', string>> {
  const e: Partial<Record<'name' | 'price' | 'stock', string>> = {};
  if (!v.name.trim()) e.name = 'Enter a product name.';
  if (nairaToKobo(v.price) === null) e.price = 'Enter a price in naira.';
  if (v.stock.trim() && !/^\d+$/.test(v.stock.trim())) e.stock = 'Enter a whole number, like 10.';
  return e;
}

/** Legal Pack Part 2, section 14: when a cancellation fee may apply. */
export const FEE_OPTIONS: Array<{ id: 'NONE' | CancellationFeeCategory; label: string; rule: string }> = [
  { id: 'NONE', label: 'No fee', rule: 'Customers can cancel without a fee before you deliver.' },
  { id: 'MADE_TO_ORDER', label: 'Made to order', rule: 'A fee applies only once work on the item has started, for example fabric cut or baking begun.' },
  { id: 'SOURCING', label: 'Sourcing', rule: 'A fee applies only after you have paid a supplier or placed a non-refundable order.' },
  { id: 'BOOKING', label: 'Booking', rule: 'A fee applies only for late cancellations or no-shows, after the free cancellation period.' },
  { id: 'REPAIR', label: 'Repair', rule: 'A fee covers parts already ordered and inspection time already spent.' },
  { id: 'STARTED_DELIVERY', label: 'Delivery started', rule: 'A non-refundable delivery fee for the dispatch cost, not a penalty on the product.' },
];

export interface PolicyInput {
  enabled: boolean;
  category?: CancellationFeeCategory;
  depositPercent?: number;
  feePercent?: number;
  fixedFeeKobo?: number;
  freeCancelHoursBefore?: number;
  noticeText?: string;
}

export function policySummary(p: PolicyInput | null | undefined): string {
  if (!p?.enabled) return 'No cancellation fee.';
  const parts: string[] = [];
  if (p.depositPercent) parts.push(`${p.depositPercent}% deposit.`);
  if (p.feePercent) parts.push(`${p.feePercent}% cancellation fee.`);
  if (p.freeCancelHoursBefore) parts.push(`Free cancellation until ${p.freeCancelHoursBefore} hours before.`);
  return parts.join(' ') || 'Cancellation fee applies.';
}
