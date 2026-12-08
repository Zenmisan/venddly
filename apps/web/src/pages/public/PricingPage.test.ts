import { expect, test } from 'bun:test';
import { planLines } from './PricingPage';

const base = { tier: 'STARTER', displayName: 'Starter', monthlyConversations: 300, maxProducts: 100, maxStaffSeats: 1, maxWhatsAppNumbers: 1, headroomPercent: 7, showsPercentageBar: true, includesStorefront: true, includesAdvisor: false, includesPrioritySupport: false, priceKobo: 850000 } as const;

test('plan lines come only from the plan config', () => {
  expect(planLines(base as never)).toEqual(['300 AI conversations a month', '7% extra allowance before the AI pauses', 'Up to 100 products', '1 team seat', 'Storefront link for your bio']);
  expect(planLines({ ...base, tier: 'PAYG', monthlyConversations: 0, headroomPercent: 0, maxProducts: null, maxStaffSeats: null, maxWhatsAppNumbers: 3, includesStorefront: false } as never)).toEqual([
    '1 credit per AI conversation',
    'Unlimited products',
    'Unlimited team seats',
    '3 WhatsApp numbers',
  ]);
});
