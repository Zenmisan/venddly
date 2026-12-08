import { describe, expect, test } from 'bun:test';
import { MORE_ITEMS, PHONE_TABS, SIDEBAR_ITEMS, SIDEBAR_SETUP_ITEMS, SIDEBAR_STORE_ITEMS, SIDEBAR_WALLET_ITEMS, sectionLabel, visibleNavItems } from './navigation';

const allDesktop = [...SIDEBAR_ITEMS];

describe('navigation', () => {
  test('desktop sidebar follows VendorMind: Store, Setup and a Wallet footer', () => {
    expect(SIDEBAR_STORE_ITEMS.map((i) => i.id)).toEqual(['home', 'insights', 'catalog', 'orders', 'inbox', 'customers']);
    expect(SIDEBAR_SETUP_ITEMS.map((i) => i.id)).toEqual(['ai', 'settings', 'guide']);
    expect(SIDEBAR_WALLET_ITEMS.map((i) => i.id)).toEqual(['money', 'plan']);
  });

  test('phone has five bottom tabs, the rest live under More', () => {
    expect(PHONE_TABS.map((i) => i.id)).toEqual(['home', 'inbox', 'orders', 'catalog', 'more']);
  });

  test('every desktop area is reachable on a phone', () => {
    const phoneIds = new Set([...PHONE_TABS, ...MORE_ITEMS].map((i) => i.id));
    for (const item of allDesktop) expect(phoneIds.has(item.id)).toBe(true);
  });

  test('a sales rep sees inbox, orders and customers but not money, catalog or settings', () => {
    const ids = visibleNavItems(allDesktop, 'SALES_REP').map((i) => i.id);
    expect(ids).toEqual(expect.arrayContaining(['inbox', 'orders', 'customers']));
    for (const hidden of ['money', 'plan', 'ai', 'catalog', 'settings']) expect(ids).not.toContain(hidden);
  });

  test('an inventory manager sees the catalog but not inbox or money', () => {
    const ids = visibleNavItems(allDesktop, 'INVENTORY_MANAGER').map((i) => i.id);
    expect(ids).toContain('catalog');
    expect(ids).not.toContain('inbox');
    expect(ids).not.toContain('money');
  });

  test('the owner sees everything', () => {
    expect(visibleNavItems(allDesktop, 'OWNER')).toHaveLength(allDesktop.length);
  });

  test('breadcrumb label picks the deepest matching area', () => {
    expect(sectionLabel('/app')).toBe('Home');
    expect(sectionLabel('/app/inbox/123')).toBe('Inbox');
    expect(sectionLabel('/app/plan')).toBe('Plan and credits');
    expect(sectionLabel('/app/settings/whatsapp')).toBe('Settings');
  });
});
