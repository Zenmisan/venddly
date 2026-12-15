import type { ConsentDocumentType } from '@venddly/shared';
import { LEGAL_VERSION } from './documents';

/**
 * In-app consent wording, word for word from Legal Pack Part 8. Each acceptance is sent to
 * POST /consents with the exact wording shown, so do not reword these without updating the pack.
 * Our cut is set to 5% (founder, 2026-12-09, may change). Credit expiry set to 12 months (founder, 2026-12-15, lawyer advice).
 */
export const CONSENTS = {
  signUp: {
    screen: 'Sign-up',
    wording: 'I agree to the Terms of Service, the Payments Terms, the Acceptable Use Policy and the Privacy Policy.',
    documents: ['TERMS_OF_SERVICE', 'PAYMENTS_TERMS', 'ACCEPTABLE_USE_POLICY', 'PRIVACY_POLICY'],
  },
  marketing: {
    screen: 'Sign-up',
    wording: 'Send me tips and product updates by email.',
    documents: [],
  },
  contactSync: {
    screen: 'Contact sync',
    note: 'Venddly reads names and phone numbers only, to protect personal chats. We never store messages from personal chats.',
    wording: "I am allowed to share my contacts' names and numbers with Venddly for this purpose.",
    documents: ['CONTACT_SYNC_CONSENT'],
  },
  goLive: {
    screen: 'Go live',
    note: 'Once you go live, the AI replies to your customers. It can make mistakes. You can pause it or take over any chat at any time.',
    wording: 'I understand and want to go live.',
    documents: ['GO_LIVE_ACKNOWLEDGMENT'],
  },
  bankAccount: {
    screen: 'Bank account',
    note: 'Customers pay through Paystack. Your share goes straight to this account. Our cut is 5%, shown on every order.',
    wording: 'This account is mine, and I agree to the Payments Terms, including how refunds and chargebacks are recovered.',
    documents: ['BANK_ACCOUNT_TERMS'],
  },
  topUp: {
    screen: 'Top-up',
    note: 'Credits expire 12 months after purchase. They cannot be withdrawn or transferred.',
    wording: 'I understand credits expire.',
    documents: ['CREDIT_EXPIRY_NOTICE'],
  },
  autoRenew: {
    screen: 'Plan',
    wording: 'I agree to be charged automatically.',
    documents: ['AUTO_RENEW_CONSENT'],
  },
} as const satisfies Record<string, { screen: string; wording: string; note?: string; documents: readonly ConsentDocumentType[] }>;

export type ConsentKey = keyof typeof CONSENTS;

/** One POST /consents body per document the tick box covers. */
export function consentRecords(key: ConsentKey) {
  const c = CONSENTS[key];
  return c.documents.map((documentType) => ({
    documentType,
    documentVersion: LEGAL_VERSION,
    screenName: c.screen,
    wordingShown: 'note' in c ? `${c.note} ${c.wording}` : c.wording,
  }));
}
