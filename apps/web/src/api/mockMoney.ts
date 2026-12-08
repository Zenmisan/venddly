import { PLAN_CONFIGS, RISK_STAGE_CONFIGS, type BillingPlansResponse, type CreditLedgerEntryDto, type SettlementRecordDto, type VenddlyInvoiceDto } from '@venddly/shared';
import type { MoneyOverview } from './money';

/**
 * Money sample data. Add ?mockBilling=payg | over | expiring | out | low to the page URL to see
 * the other Figma plan states (sample-data mode only).
 */
const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
const days = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

const state = {
  autoRenew: true,
  cancelAtPeriodEnd: false,
  payout: null as null | { bankName: string; accountName: string; accountNumber: string },
};

function variant() {
  try {
    return new URLSearchParams(window.location.search).get('mockBilling');
  } catch {
    return null;
  }
}

function overview(): MoneyOverview {
  const v = variant();
  const payg = v === 'payg' || v === 'out' || v === 'low';
  return {
    sales: {
      weekGrossKobo: 412_500_00,
      nextSettlementLabel: 'Weekly (Stage 1)',
      riskStage: 'NEW',
      stageLimits: RISK_STAGE_CONFIGS.NEW,
      cleanOrdersCount: 2,
      daysActive: 8,
      outstandingDebtKobo: v === 'owed' ? 39_000_00 : 0,
      payoutVerified: Boolean(state.payout),
      payoutBankName: state.payout?.bankName ?? null,
      payoutAccountName: state.payout?.accountName ?? null,
      payoutAccountNumberMasked: state.payout ? `••••••${state.payout.accountNumber.slice(-4)}` : null,
      dvaEnabled: true,
      dvaAccountNumber: '0123456789',
      dvaBankName: null,
    },
    billing: {
      tier: payg ? 'PAYG' : 'STARTER',
      status: 'ACTIVE',
      usagePercent: v === 'over' ? 104 : 62,
      creditsRemaining: v === 'out' ? 0 : v === 'low' ? 150 : payg ? 1240 : 320,
      inHeadroom: v === 'over',
      autoRenew: state.autoRenew,
      currentPeriodEnd: days(20),
      nextExpiryDate: v === 'expiring' ? days(7) : days(60),
      cancelAtPeriodEnd: state.cancelAtPeriodEnd,
      monthlyAllowanceUsed: v === 'over' ? 312 : 186,
      monthlyAllowanceTotal: payg ? null : 300,
      cardBrand: 'Visa',
      cardLast4: '4417',
      borrowedHeadroomUsed: v === 'over' ? 12 : 0,
    },
  };
}

const plans: BillingPlansResponse = {
  plans: (['FREE', 'STARTER', 'PRO', 'PAYG'] as const).map((t) => ({ ...PLAN_CONFIGS[t], priceKobo: t === 'FREE' ? 0 : null })),
  creditPackages: [
    { id: 'pack-500', label: '500', credits: 500, priceKobo: 0, subscriberPriceKobo: 0, bonusCredits: 0 },
    { id: 'pack-1000', label: '1,000', credits: 1000, priceKobo: 0, subscriberPriceKobo: 0, bonusCredits: 0 },
    { id: 'pack-2500', label: '2,500', credits: 2500, priceKobo: 0, subscriberPriceKobo: 0, bonusCredits: 0 },
  ],
  creditExpiryDays: 90,
};

const settlements: SettlementRecordDto[] = [
  { id: 'st3', storeId: STORE, totalOrdersCount: 1, grossSalesKobo: 39_000_00, platformFeeKobo: 0, netSettledKobo: 39_000_00, status: 'PENDING', settledAt: null, createdAt: days(0) },
  { id: 'st2', storeId: STORE, totalOrdersCount: 6, grossSalesKobo: 213_500_00, platformFeeKobo: 4_270_00, netSettledKobo: 209_230_00, status: 'SETTLED', settledAt: days(-3), createdAt: days(-3) },
  { id: 'st1', storeId: STORE, totalOrdersCount: 5, grossSalesKobo: 199_000_00, platformFeeKobo: 3_980_00, netSettledKobo: 195_020_00, status: 'SETTLED', settledAt: days(-10), createdAt: days(-10) },
];
const ledger: CreditLedgerEntryDto[] = [
  { id: 'l3', storeId: STORE, deltaCredits: -1, remainingCredits: 0, reason: 'CONVERSATION', referenceId: null, expiresAt: null, createdAt: days(0) },
  { id: 'l2', storeId: STORE, deltaCredits: 500, remainingCredits: 320, reason: 'TOPUP', referenceId: 'ps_ref_2', expiresAt: days(60), createdAt: days(-30) },
  { id: 'l1', storeId: STORE, deltaCredits: 300, remainingCredits: 0, reason: 'PLAN_ALLOWANCE', referenceId: null, expiresAt: days(-2), createdAt: days(-32) },
];
const invoices: VenddlyInvoiceDto[] = [
  { id: 'i3', invoiceNumber: 'VD-2026-0011', storeId: STORE, type: 'SUBSCRIPTION', subtotalKobo: 0, vatKobo: 0, totalKobo: 0, status: 'PAID', issuedAt: days(-8) },
  { id: 'i2', invoiceNumber: 'VD-2026-0010', storeId: STORE, type: 'CREDIT_TOPUP', subtotalKobo: 0, vatKobo: 0, totalKobo: 0, status: 'PAID', issuedAt: days(-30) },
  { id: 'i1', invoiceNumber: 'VD-2026-0009', storeId: STORE, type: 'SUBSCRIPTION', subtotalKobo: 0, vatKobo: 0, totalKobo: 0, status: 'PAID', issuedAt: days(-38) },
];
const banks = [
  { code: '058', name: 'GTBank' },
  { code: '044', name: 'Access Bank' },
  { code: '057', name: 'Zenith Bank' },
  { code: '033', name: 'UBA' },
  { code: '011', name: 'First Bank' },
  { code: '50211', name: 'Kuda' },
  { code: '999992', name: 'OPay' },
  { code: '50515', name: 'Moniepoint' },
];

const body = (init: RequestInit) => (typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {});
type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
const S = '^\\/api\\/v1\\/stores\\/[^/]+';
const page = <T,>(items: T[]) => ({ items, nextCursor: null });

export const moneyRoutes: Array<[string, RegExp, Handler]> = [
  ['GET', new RegExp(`${S}\\/money\\/overview$`), overview],
  ['POST', new RegExp(`${S}\\/money\\/debt\\/pay$`), () => ({ authorizationUrl: 'mock://paystack', reference: `debt_${Date.now()}`, amountKobo: 39_000_00 })],
  ['GET', /^\/api\/v1\/billing\/plans$/, () => plans],
  ['GET', /^\/api\/v1\/banks$/, () => page(banks)],
  ['GET', new RegExp(`${S}\\/settlements$`), () => page(settlements)],
  ['GET', new RegExp(`${S}\\/billing\\/credits\\/ledger$`), () => page(ledger)],
  ['GET', new RegExp(`${S}\\/billing\\/invoices$`), () => page(invoices)],
  [
    'POST',
    new RegExp(`${S}\\/billing\\/subscribe$`),
    (_m, init) => {
      const tier = body(init).tier;
      const v = overview();
      if ((tier === 'FREE' || tier === 'PAYG') && (v.billing.tier === 'STARTER' || v.billing.tier === 'PRO'))
        return { __status: 409, error: { code: 'CANCEL_PLAN_FIRST', message: 'Cancel your plan first.' } };
      return tier === 'FREE' || tier === 'PAYG' ? { switched: true, tier } : { authorizationUrl: 'mock://paystack', reference: `sub_${Date.now()}` };
    },
  ],
  [
    'POST',
    new RegExp(`${S}\\/billing\\/topup$`),
    (_m, init) => {
      const pack = plans.creditPackages.find((p) => p.id === body(init).packageId);
      return { authorizationUrl: 'mock://paystack', reference: `top_${Date.now()}`, credits: pack?.credits ?? 0, amountKobo: pack?.priceKobo ?? 0 };
    },
  ],
  [
    'POST',
    new RegExp(`${S}\\/billing\\/cancel$`),
    () => {
      state.cancelAtPeriodEnd = true;
      state.autoRenew = false;
      return { cancelAtPeriodEnd: true, currentPeriodEnd: days(20) };
    },
  ],
  [
    'POST',
    new RegExp(`${S}\\/payout-setup\\/resolve$`),
    (_m, init) => {
      const n = String(body(init).accountNumber ?? '');
      return n.startsWith('000') ? { __status: 400, error: { code: 'ACCOUNT_NOT_FOUND', message: 'Account not found.' } } : { accountName: 'MAMA CEE KITCHEN', accountNumber: n };
    },
  ],
  [
    'POST',
    new RegExp(`${S}\\/payout-setup$`),
    (_m, init) => {
      const b = body(init);
      state.payout = { bankName: String(b.bankName), accountName: 'MAMA CEE KITCHEN', accountNumber: String(b.accountNumber) };
      return { payoutAccountName: 'MAMA CEE KITCHEN', paystackSubaccountCode: 'ACCT_mock', payoutVerified: true };
    },
  ],
];
