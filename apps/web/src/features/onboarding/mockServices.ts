/**
 * Stand-ins until the real endpoints exist. Each one names the request it is waiting on.
 * Nothing here talks to a server.
 */
import { formatNairaFromKobo } from '@venddly/shared';
import type { DraftProduct } from './OnboardingDraft';

/** Pairing codes come from apps/fleet via the API (POST .../whatsapp/pair). */
export function mockPairingCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const pick = () => letters[Math.floor(Math.random() * letters.length)];
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `${pick()}${pick()}${pick()}${pick()}-${digits}`;
}

/** Bank list and account-name lookup: api_requests.md #3. Short list for the mock only. */
export const MOCK_BANKS = [
  { code: '044', name: 'Access Bank' },
  { code: '058', name: 'GTBank' },
  { code: '011', name: 'First Bank' },
  { code: '033', name: 'UBA' },
  { code: '057', name: 'Zenith Bank' },
  { code: '50211', name: 'Kuda' },
  { code: '999992', name: 'OPay' },
  { code: '50515', name: 'Moniepoint' },
] as const;

export async function mockResolveAccountName(storeName: string): Promise<string> {
  await new Promise((r) => setTimeout(r, 600));
  return (storeName.trim() || 'Account holder').toUpperCase();
}

/**
 * Practice replies for "Test your AI". The real sandbox runs the store's AI on the server;
 * this only answers price questions from the products added during setup.
 */
export function mockPracticeReply(message: string, products: DraftProduct[]): string {
  const text = message.toLowerCase();
  const match = products.find((p) => text.includes(p.name.toLowerCase()) || p.name.toLowerCase().split(' ').some((w) => w.length > 3 && text.includes(w)));
  if (match) return `The ${match.name.toLowerCase()} is ${formatNairaFromKobo(match.priceKobo)}. Want me to send a payment link?`;
  if (products.length > 0) {
    const list = products.slice(0, 3).map((p) => `${p.name} (${formatNairaFromKobo(p.priceKobo)})`).join(', ');
    return `We have ${list}. Which one would you like?`;
  }
  return 'Thanks for your message! Add some products and I can tell customers about prices and stock.';
}
