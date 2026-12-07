/** Form checks for onboarding. Messages say what to fix, in plain words. */

export function normalizeNigerianPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, '');
  let national: string;
  if (digits.startsWith('234') && digits.length === 13) national = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 11) national = digits.slice(1);
  else return null;
  // Nigerian mobile prefixes start with 7, 8 or 9 (070x, 080x, 081x, 090x, 091x).
  return /^[789][01]\d{8}$/.test(national) ? `+234${national}` : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export interface CreateAccountInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export function validateCreateAccount(v: CreateAccountInput): FieldErrors<keyof CreateAccountInput> {
  const errors: FieldErrors<keyof CreateAccountInput> = {};
  if (!v.name.trim()) errors.name = 'Enter your name.';
  if (!EMAIL.test(v.email.trim())) errors.email = 'Enter a valid email address.';
  if (!normalizeNigerianPhone(v.phone)) errors.phone = 'Enter a Nigerian mobile number, like 0803 000 0000.';
  if (v.password.length < 8) errors.password = 'Use at least 8 characters.';
  return errors;
}

export interface StoreProfileInput {
  storeName: string;
  aiName: string;
  deliveryAreas: string;
}

export function validateStoreProfile(v: StoreProfileInput): FieldErrors<keyof StoreProfileInput> {
  return v.storeName.trim() ? {} : { storeName: 'Enter your store name.' };
}

/** "18,500" or "₦2,000.50" to integer kobo. Null when empty, zero or not a price. */
export function parseNairaToKobo(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [naira, kobo = ''] = cleaned.split('.');
  const total = Number(naira) * 100 + Number(kobo.padEnd(2, '0'));
  return total > 0 ? total : null;
}

export function validateAccountNumber(input: string): string | undefined {
  return /^\d{10}$/.test(input.trim()) ? undefined : 'Account numbers have 10 digits.';
}
