/**
 * The product demo as one timeline. Everything on screen is a pure function of time t (ms),
 * so the live page and the frame-by-frame recording show exactly the same thing.
 * Demo store and sample data only. No real customer.
 */

export type Sender = 'buyer' | 'ai' | 'owner';
export type Msg = { id: string; at: number; from: Sender; text: string; kind?: 'product' | 'quote' | 'paylink' | 'track' };
export type MerchantScreen = 'inbox' | 'catalog' | 'chat' | 'order' | 'money';
export type PhoneScreen = 'chat' | 'checkout' | 'paid' | 'tracking';
export type OrderStatus = 'NONE' | 'PENDING_PAYMENT' | 'PAID' | 'OUT_FOR_DELIVERY';

export const DEMO_LENGTH = 61_000;
export const STORE = { name: "Mama Cee's Fabrics", ai: 'Amaka', buyer: 'Chioma', order: '1042' };

export const MESSAGES: Msg[] = [
  { id: 'm1', at: 4_500, from: 'buyer', text: 'Hi, how much is the ankara bag?' },
  { id: 'm2', at: 6_800, from: 'ai', text: 'Hi Chioma! The Ankara bag is ₦18,500. We have it in Red and Blue. Which one would you like?', kind: 'product' },
  { id: 'm3', at: 11_000, from: 'buyer', text: 'Red. I want 2, deliver to Lekki' },
  { id: 'm4', at: 14_200, from: 'ai', text: '2 × Ankara bag (Red)  ₦37,000\nDelivery to Lekki  ₦2,000\nTotal  ₦39,000\n\nShall I send your payment link?', kind: 'quote' },
  { id: 'm5', at: 19_000, from: 'buyer', text: 'Can you do 35k?' },
  { id: 'm6', at: 21_000, from: 'ai', text: 'Let me check with the owner. One moment.' },
  { id: 'm7', at: 27_000, from: 'owner', text: 'For you, ₦37,500 with delivery.' },
  { id: 'm8', at: 30_000, from: 'ai', text: 'Here is your secure payment link for ₦37,500.', kind: 'paylink' },
  { id: 'm9', at: 38_500, from: 'ai', text: 'Payment received. Thank you, Chioma! Order #1042 is confirmed.' },
  { id: 'm10', at: 44_300, from: 'ai', text: 'Your order is on its way. Track it here.', kind: 'track' },
  { id: 'm11', at: 51_500, from: 'buyer', text: 'Thank you!' },
  { id: 'm12', at: 53_200, from: 'ai', text: 'You are welcome. Enjoy your bags!' },
];

/** [from, to) windows where someone is typing before a message. */
const TYPING: Array<[number, number, Exclude<Sender, 'buyer'>]> = [
  [5_300, 6_800, 'ai'],
  [12_000, 14_200, 'ai'],
  [19_800, 21_000, 'ai'],
  [24_800, 27_000, 'owner'],
  [29_200, 30_000, 'ai'],
  [52_300, 53_200, 'ai'],
];

const CAPTIONS: Array<[number, number, string]> = [
  [3_500, 11_000, 'Customers message your own WhatsApp number. Your AI replies in seconds.'],
  [11_000, 19_000, 'It checks live stock and your delivery fees before it quotes.'],
  [19_000, 29_000, 'Discounts and anything outside your rules come to you. Take over in one tap.'],
  [29_000, 41_000, 'Customers pay inside the chat with Paystack. The order is made for you.'],
  [41_000, 50_000, 'Update the order and your customer is told automatically.'],
  [50_000, 55_800, 'Sales money goes to your bank through Paystack. Venddly never holds it.'],
];

const TOASTS: Array<[number, number, { title: string; body: string }]> = [
  [21_400, 24_000, { title: 'Chioma needs you', body: 'She asked for a discount. The AI is waiting for you.' }],
  [36_800, 40_500, { title: 'New paid order #1042', body: 'Chioma paid ₦37,500 for 2 Ankara bags (Red).' }],
];

const MERCHANT_SCREENS: Array<[number, MerchantScreen]> = [
  [0, 'inbox'],
  [11_800, 'catalog'],
  [21_400, 'chat'],
  [36_800, 'order'],
  [50_000, 'money'],
];

const PHONE_SCREENS: Array<[number, PhoneScreen]> = [
  [0, 'chat'],
  [32_000, 'checkout'],
  [36_500, 'paid'],
  [38_200, 'chat'],
  [46_500, 'tracking'],
  [50_500, 'chat'],
];

const last = <T>(list: Array<[number, T]>, t: number) => list.filter(([at]) => at <= t).at(-1)![1];
const within = <T>(list: Array<[number, number, T]>, t: number) => list.find(([a, b]) => t >= a && t < b)?.[2] ?? null;

/** 0 to 1 over `dur` ms after `at`, eased out. */
export function appear(t: number, at: number, dur = 350) {
  const x = Math.min(1, Math.max(0, (t - at) / dur));
  return 1 - (1 - x) ** 3;
}

export function stateAt(time: number) {
  const t = Math.min(Math.max(time, 0), DEMO_LENGTH - 1);
  const scene = t < 3_500 ? 'intro' : t >= 55_800 ? 'outro' : 'story';
  const orderStatus: OrderStatus = t >= 43_500 ? 'OUT_FOR_DELIVERY' : t >= 36_500 ? 'PAID' : t >= 30_000 ? 'PENDING_PAYMENT' : 'NONE';
  return {
    t,
    scene: scene as 'intro' | 'story' | 'outro',
    messages: MESSAGES.filter((m) => m.at <= t),
    typing: TYPING.find(([a, b]) => t >= a && t < b)?.[2] ?? null,
    caption: within(CAPTIONS, t),
    toast: within(TOASTS, t),
    phone: last(PHONE_SCREENS, t),
    checkoutPressed: t >= 35_000,
    merchant: {
      screen: last(MERCHANT_SCREENS, t),
      /** Stock held for Chioma's cart while she decides. */
      held: t >= 12_600 ? 2 : 0,
      stock: t >= 36_500 ? 3 : 5,
      handoff: t >= 21_000 && t < 29_000,
      takenOver: t >= 23_600 && t < 29_000,
      takeOverPressed: t >= 23_300 && t < 23_600,
      orderStatus,
      deliveryPressed: t >= 43_100 && t < 43_500,
    },
  };
}
export type DemoState = ReturnType<typeof stateAt>;
