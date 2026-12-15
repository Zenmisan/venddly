import { createHmac, timingSafeEqual } from 'node:crypto';
import type { PlanTier } from '@venddly/shared';

const PAYSTACK_BASE_URL = 'https://api.paystack.co';

export type AllowedSettlementSchedule = 'auto' | 'weekly' | 'monthly';

export interface CreditPackage {
  id: string;
  label: string;
  credits: number;
  amountKobo: number;
  subscriberAmountKobo: number;
}

/**
 * Authoritative server-side credit packages (placeholder NGN pricing in Kobo).
 * Client sends ONLY `packageId` or `credits`; server computes `amountKobo`.
 */
export const CREDIT_PACKAGES: readonly CreditPackage[] = [
  { id: 'pack_100', label: '100 AI Credits', credits: 100, amountKobo: 3_000 * 100, subscriberAmountKobo: 2_000 * 100 },
  { id: 'pack_300', label: '300 AI Credits', credits: 300, amountKobo: 8_500 * 100, subscriberAmountKobo: 6_000 * 100 },
  { id: 'pack_1000', label: '1,000 AI Credits', credits: 1000, amountKobo: 25_000 * 100, subscriberAmountKobo: 19_000 * 100 },
] as const;

export const PLAN_MONTHLY_PRICE_KOBO: Record<Exclude<PlanTier, 'FREE' | 'PAYG' | 'ENTERPRISE'>, number> = {
  STARTER: 8_500 * 100, // ₦8,500/mo placeholder
  PRO: 30_000 * 100, // ₦30,000/mo placeholder
};

const UNIT_CREDIT_KOBO_PAYG = 30 * 100; // ₦30/credit
const UNIT_CREDIT_KOBO_SUBSCRIBER = 20 * 100; // ₦20/credit subscriber perk

export function resolveCreditTopupQuote(params: {
  packageId?: string;
  credits?: number;
  isSubscriber: boolean;
}): { credits: number; amountKobo: number; packageId?: string } {
  if (params.packageId) {
    const pkg = CREDIT_PACKAGES.find((p) => p.id === params.packageId);
    if (!pkg) {
      throw new Error(`Unknown credit package: ${params.packageId}`);
    }
    return {
      packageId: pkg.id,
      credits: pkg.credits,
      amountKobo: params.isSubscriber ? pkg.subscriberAmountKobo : pkg.amountKobo,
    };
  }

  if (params.credits && Number.isInteger(params.credits) && params.credits >= 10) {
    const unitKobo = params.isSubscriber ? UNIT_CREDIT_KOBO_SUBSCRIBER : UNIT_CREDIT_KOBO_PAYG;
    return {
      credits: params.credits,
      amountKobo: params.credits * unitKobo,
    };
  }

  throw new Error('Provide a valid packageId or credits count (>= 10)');
}

export interface SplitCalculationInput {
  orderTotalKobo: number;
  platformCutBps: number; // e.g. 500 = 5.00% (includes Paystack fee since bearer is 'account')
  outstandingDebtKobo?: number;
  maxDebtRecoveryShareBps?: number; // default 5000 = cap recovery at 50% of merchant share per order
}

export interface SplitCalculationResult {
  orderTotalKobo: number;
  platformCutKobo: number;
  debtRecoveryKobo: number;
  totalVenddlyChargeKobo: number; // passed as Paystack transaction_charge
  merchantShareKobo: number;
  estimatedPaystackFeeKobo: number;
}

/**
 * Computes Paystack Native Split amounts (`bearer: "account"`).
 * Venddly carries Paystack's processing fee inside `platformCutKobo`.
 * If the merchant owes post-payout refund/chargeback debt, Venddly exercises contractual
 * set-off by increasing `transaction_charge` up to `maxDebtRecoveryShareBps` of the merchant's share.
 */
export function computeSplitTransaction(input: SplitCalculationInput): SplitCalculationResult {
  if (input.orderTotalKobo <= 0) {
    throw new Error('orderTotalKobo must be positive');
  }

  // Nigerian Paystack local fee estimate: 1.5% + ₦100 (waived under ₦2,500), capped at ₦2,000
  const rawFee =
    Math.round(input.orderTotalKobo * 0.015) + (input.orderTotalKobo >= 250_000 ? 10_000 : 0);
  const estimatedPaystackFeeKobo = Math.min(rawFee, 200_000);

  const platformCutKobo = Math.round((input.orderTotalKobo * input.platformCutBps) / 10_000);
  const baseMerchantShareKobo = Math.max(0, input.orderTotalKobo - platformCutKobo);

  const outstandingDebt = Math.max(0, input.outstandingDebtKobo ?? 0);
  const maxRecoveryBps = input.maxDebtRecoveryShareBps ?? 5_000;
  const maxRecoverableOnOrder = Math.floor((baseMerchantShareKobo * maxRecoveryBps) / 10_000);
  const debtRecoveryKobo = Math.min(outstandingDebt, maxRecoverableOnOrder);

  const totalVenddlyChargeKobo = platformCutKobo + debtRecoveryKobo;
  const merchantShareKobo = input.orderTotalKobo - totalVenddlyChargeKobo;

  return {
    orderTotalKobo: input.orderTotalKobo,
    platformCutKobo,
    debtRecoveryKobo,
    totalVenddlyChargeKobo,
    merchantShareKobo,
    estimatedPaystackFeeKobo,
  };
}

/**
 * Timing-safe HMAC-SHA512 verification for Paystack webhooks.
 */
export function verifyPaystackWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secretKey = process.env['PAYSTACK_WEBHOOK_SECRET'] || process.env['PAYSTACK_SECRET_KEY'] || '',
): boolean {
  if (!signatureHeader || !secretKey) return false;
  const expected = createHmac('sha512', secretKey).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signatureHeader.trim(), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export class PaystackService {
  private static getSecret(): string {
    const key = process.env['PAYSTACK_SECRET_KEY'];
    if (!key) {
      throw new Error('PAYSTACK_SECRET_KEY environment variable is required');
    }
    return key;
  }

  private static async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.getSecret()}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

    const json = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T };
    if (!res.ok || json.status === false) {
      throw new Error(`Paystack API error (${res.status}): ${json.message || res.statusText}`);
    }
    return json.data as T;
  }

  static async listNigerianBanks(): Promise<Array<{ code: string; name: string }>> {
    if (!process.env['PAYSTACK_SECRET_KEY']) {
      return [
        { code: '044', name: 'Access Bank' },
        { code: '058', name: 'Guaranty Trust Bank (GTBank)' },
        { code: '057', name: 'Zenith Bank' },
        { code: '033', name: 'United Bank for Africa (UBA)' },
        { code: '011', name: 'First Bank of Nigeria' },
        { code: '999992', name: 'OPay' },
        { code: '50515', name: 'Moniepoint MFB' },
        { code: '50211', name: 'Kuda Bank' },
        { code: '999991', name: 'PalmPay' },
        { code: '035', name: 'Wema Bank' },
      ];
    }
    const data = await this.request<Array<{ code: string; name: string }>>('/bank?country=nigeria&perPage=100');
    return data.map((b) => ({ code: b.code, name: b.name }));
  }

  static async resolveBankAccount(accountNumber: string, bankCode: string): Promise<{ accountName: string; accountNumber: string }> {
    const data = await this.request<{ account_name: string; account_number: string }>(
      `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
    );
    return { accountName: data.account_name, accountNumber: data.account_number };
  }

  static async createSubaccount(params: {
    businessName: string;
    bankCode: string;
    accountNumber: string;
    percentageCharge: number;
    settlementSchedule?: AllowedSettlementSchedule;
  }): Promise<{ subaccountCode: string }> {
    if ((params.settlementSchedule as string) === 'manual') {
      throw new Error('Paystack "manual" settlement schedule is forbidden (zero-escrow compliance)');
    }

    const data = await this.request<{ subaccount_code: string }>('/subaccount', {
      method: 'POST',
      body: JSON.stringify({
        business_name: params.businessName,
        settlement_bank: params.bankCode,
        account_number: params.accountNumber,
        percentage_charge: params.percentageCharge,
        ...(params.settlementSchedule ? { settlement_schedule: params.settlementSchedule } : {}),
      }),
    });

    return { subaccountCode: data.subaccount_code };
  }

  static async updateSubaccountSchedule(
    subaccountCode: string,
    schedule: AllowedSettlementSchedule,
  ): Promise<void> {
    if ((schedule as string) === 'manual') {
      throw new Error('Paystack "manual" settlement schedule is forbidden (zero-escrow compliance)');
    }
    await this.request(`/subaccount/${encodeURIComponent(subaccountCode)}`, {
      method: 'PUT',
      body: JSON.stringify({ settlement_schedule: schedule }),
    });
  }

  static async updateSubaccountPercentage(
    subaccountCode: string,
    percentageCharge: number,
  ): Promise<void> {
    await this.request(`/subaccount/${encodeURIComponent(subaccountCode)}`, {
      method: 'PUT',
      body: JSON.stringify({ percentage_charge: percentageCharge }),
    });
  }

  /**
   * Loop B: Buyer -> Merchant native split checkout (`bearer: "account"`).
   */
  static async initializeSplitCheckout(params: {
    email: string;
    amountKobo: number;
    reference: string;
    subaccountCode: string;
    transactionChargeKobo: number;
    callbackUrl?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{ authorizationUrl: string; reference: string }> {
    const data = await this.request<{ authorization_url: string; reference: string }>('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: params.email,
        amount: params.amountKobo,
        reference: params.reference,
        subaccount: params.subaccountCode,
        transaction_charge: params.transactionChargeKobo,
        bearer: 'account', // Venddly carries Paystack fee inside its cut
        callback_url: params.callbackUrl,
        metadata: params.metadata,
      }),
    });

    return { authorizationUrl: data.authorization_url, reference: data.reference };
  }

  /**
   * Loop A: Merchant -> Venddly billing (subscriptions & closed-loop credit top-ups).
   */
  static async initializeVenddlyBillingCheckout(params: {
    email: string;
    amountKobo: number;
    reference: string;
    callbackUrl?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{ authorizationUrl: string; reference: string }> {
    const data = await this.request<{ authorization_url: string; reference: string }>('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: params.email,
        amount: params.amountKobo,
        reference: params.reference,
        callback_url: params.callbackUrl,
        metadata: params.metadata,
      }),
    });

    return { authorizationUrl: data.authorization_url, reference: data.reference };
  }

  static async createRefund(params: {
    transactionReference: string;
    amountKobo?: number;
    merchantNote?: string;
  }): Promise<{ refundId: string; status: string }> {
    const data = await this.request<{ id: number | string; status: string }>('/refund', {
      method: 'POST',
      body: JSON.stringify({
        transaction: params.transactionReference,
        ...(params.amountKobo ? { amount: params.amountKobo } : {}),
        ...(params.merchantNote ? { merchant_note: params.merchantNote } : {}),
      }),
    });

    return { refundId: String(data.id), status: data.status };
  }

  /**
   * Feature-flagged Dedicated Virtual Account (disabled at launch until Paystack & lawyer confirm).
   */
  static async createDedicatedVirtualAccount(params: {
    customerCode: string;
    subaccountCode: string;
    preferredBank?: string;
  }): Promise<{ accountNumber: string; bankName: string }> {
    if (process.env['FEATURE_BANK_TRANSFER_DVA'] !== 'true') {
      throw new Error('FEATURE_BANK_TRANSFER_DVA is disabled at launch');
    }
    const data = await this.request<{ account_number: string; bank: { name: string } }>('/dedicated_account', {
      method: 'POST',
      body: JSON.stringify({
        customer: params.customerCode,
        subaccount: params.subaccountCode,
        preferred_bank: params.preferredBank ?? 'wema-bank',
      }),
    });

    return { accountNumber: data.account_number, bankName: data.bank.name };
  }
}
