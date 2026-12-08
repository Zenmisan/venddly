import { describe, expect, test } from 'bun:test';
import { FEE_OPTIONS, nairaToKobo, policySummary, stockView, validateProduct } from './catalogModel';

const p = { stock: 10, reservedStock: 0, lowStockThreshold: 3, isMadeToOrder: false, variants: [] as { stock: number; reservedStock: number }[] };

describe('stockView', () => {
  test('Figma badges: Active / Low stock / Sold out, phone shows N left', () => {
    expect(stockView(p)).toEqual({ status: 'Active', tone: 'success', left: '10 left', inventory: '10 in stock' });
    expect(stockView({ ...p, stock: 2 })).toMatchObject({ status: 'Low stock', tone: 'warning', left: '2 left' });
    expect(stockView({ ...p, stock: 0 })).toMatchObject({ status: 'Sold out', tone: 'danger', left: 'Sold out' });
  });
  test('reserved stock is not available', () => {
    expect(stockView({ ...p, stock: 4, reservedStock: 2 }).left).toBe('2 left');
  });
  test('variants add up', () => {
    expect(stockView({ ...p, stock: 0, variants: [{ stock: 5, reservedStock: 0 }, { stock: 5, reservedStock: 0 }] }).inventory).toBe('10 in stock');
  });
  test('hidden products say so first', () => {
    expect(stockView({ ...p, isActive: false })).toMatchObject({ status: 'Hidden', tone: 'neutral', left: 'Hidden' });
  });
  test('made to order never sells out', () => {
    expect(stockView({ ...p, stock: 0, isMadeToOrder: true })).toMatchObject({ status: 'Active', left: 'Made to order' });
  });
});

describe('nairaToKobo', () => {
  test('accepts commas and a naira sign', () => {
    expect(nairaToKobo('18,500')).toBe(1_850_000);
    expect(nairaToKobo('₦ 6000.50')).toBe(600_050);
    expect(nairaToKobo('')).toBeNull();
    expect(nairaToKobo('abc')).toBeNull();
  });
});

describe('validateProduct', () => {
  test('price required (Figma "Check the price")', () => {
    expect(validateProduct({ name: 'Ankara bag', price: '', stock: '10' })).toEqual({ price: 'Enter a price in naira.' });
  });
  test('name and whole-number stock', () => {
    expect(validateProduct({ name: ' ', price: '100', stock: '1.5' })).toEqual({ name: 'Enter a product name.', stock: 'Enter a whole number, like 10.' });
    expect(validateProduct({ name: 'Bag', price: '100', stock: '' })).toEqual({});
  });
});

describe('cancellation policy', () => {
  test('options follow the Legal Pack categories, plus No fee', () => {
    expect(FEE_OPTIONS.map((o) => o.id)).toEqual(['NONE', 'MADE_TO_ORDER', 'SOURCING', 'BOOKING', 'REPAIR', 'STARTED_DELIVERY']);
  });
  test('summary names deposit and free period', () => {
    expect(policySummary({ enabled: true, category: 'BOOKING', depositPercent: 30, freeCancelHoursBefore: 48 })).toBe(
      '30% deposit. Free cancellation until 48 hours before.',
    );
    expect(policySummary({ enabled: false })).toBe('No cancellation fee.');
  });
});
