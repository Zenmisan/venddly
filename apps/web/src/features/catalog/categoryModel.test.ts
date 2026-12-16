import { describe, expect, test } from 'bun:test';
import { CATEGORY_RULES, getCategoryRule, type ProofDocumentDto } from '@venddly/shared';
import {
  filterPickerGroups,
  BLOCKED_COPY,
  PROOF_LABELS,
  bannedCategories,
  catalogAttention,
  statementFor,
  PROOF_STATEMENT,
  fromFieldValues,
  latestProof,
  pickable,
  formProofs,
  hasConsignmentProof,
  needsNewProof,
  pickerGroups,
  toFieldValues,
  validateCategoryFields,
} from './categoryModel';

const proof = (over: Partial<ProofDocumentDto>): ProofDocumentDto => ({
  id: 'x',
  storeId: 's',
  productId: null,
  type: 'NAFDAC_REG',
  number: null,
  fileUrl: 'https://f/x.pdf',
  issuedAt: null,
  expiresAt: null,
  status: 'AWAITING_REVIEW',
  reviewerNote: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  ...over,
});

describe('category picker', () => {
  test('every allowed category is in exactly one group, banned ones are not', () => {
    const picked = pickerGroups().flatMap((g) => g.rules.map((r) => r.id));
    const allowed = CATEGORY_RULES.filter((r) => r.level !== 'BANNED').map((r) => r.id);
    expect(picked.sort()).toEqual(allowed.sort());
    expect(bannedCategories().every((r) => !picked.includes(r.id))).toBe(true);
  });

  test('tobacco and vapes are banned', () => {
    expect(getCategoryRule('banned_tobacco')?.level).toBe('BANNED');
    expect(getCategoryRule('banned_vapes')?.level).toBe('BANNED');
  });

  test('every proof type and blocked reason has copy without em dashes', () => {
    for (const s of [...Object.values(PROOF_LABELS), ...Object.values(BLOCKED_COPY).flatMap((c) => [c.label, c.body])]) {
      expect(s).not.toContain('—');
    }
  });
});

describe('category fields', () => {
  const phones = getCategoryRule('phones')!;
  const alcohol = getCategoryRule('alcohol')!;

  test('required fields and IMEI format', () => {
    expect(validateCategoryFields(phones, {})).toMatchObject({ imei: expect.any(String), condition: expect.any(String) });
    expect(validateCategoryFields(phones, { imei: '12345', condition: 'New' }).imei).toContain('15 digits');
    expect(validateCategoryFields(phones, { imei: '356938035643809, 356938035643817', condition: 'New' })).toEqual({});
  });

  test('numbers must be numbers', () => {
    expect(validateCategoryFields(alcohol, { nafdacNumber: 'A1-1234', volumeMl: 'big' }).volumeMl).toBe('Enter a number.');
  });

  test('round trip keeps only this category keys and types', () => {
    const stored = fromFieldValues(alcohol, { nafdacNumber: ' A1-1234 ', volumeMl: '750', abv: '', imei: 'x' });
    expect(stored).toEqual({ nafdacNumber: 'A1-1234', volumeMl: 750 });
    const food = getCategoryRule('cooked_food')!;
    expect(fromFieldValues(food, { allergens: 'Nuts, Milk' })).toEqual({ allergens: ['Nuts', 'Milk'] });
    expect(toFieldValues({ allergens: ['Nuts', 'Milk'], volumeMl: 750 })).toEqual({ allergens: 'Nuts, Milk', volumeMl: '750' });
  });
});

describe('proofs', () => {
  test('latest proof by scope', () => {
    const list = [
      proof({ id: 'old', productId: 'p1', createdAt: '2026-11-01T00:00:00.000Z', status: 'REJECTED' }),
      proof({ id: 'new', productId: 'p1', createdAt: '2026-12-01T00:00:00.000Z' }),
      proof({ id: 'store', type: 'PCN_LICENCE', status: 'VERIFIED_FOR_LISTING' }),
    ];
    expect(latestProof(list, 'NAFDAC_REG', 'PRODUCT', 'p1')?.id).toBe('new');
    expect(latestProof(list, 'NAFDAC_REG', 'PRODUCT', undefined)).toBeUndefined();
    expect(latestProof(list, 'PCN_LICENCE', 'STORE', 'p1')?.id).toBe('store');
  });

  test('a new proof is needed only when missing, rejected or expired', () => {
    expect(needsNewProof(undefined)).toBe(true);
    expect(needsNewProof(proof({ status: 'REJECTED' }))).toBe(true);
    expect(needsNewProof(proof({ status: 'EXPIRED' }))).toBe(true);
    expect(needsNewProof(proof({ status: 'AWAITING_REVIEW' }))).toBe(false);
    expect(needsNewProof(proof({ status: 'VERIFIED_FOR_LISTING' }))).toBe(false);
  });
});

test('catalog attention label', () => {
  expect(catalogAttention({ categoryId: 'clothing', blockedReason: null })).toBeNull();
  expect(catalogAttention({ categoryId: null })?.label).toBe('Choose a category');
  expect(catalogAttention({ categoryId: 'alcohol', blockedReason: 'PROOF_PENDING' })).toEqual({ label: 'Document being checked', tone: 'warning' });
});

test('statement to confirm when listing', () => {
  expect(statementFor(getCategoryRule('cooked_food'))).toContain('food hygiene');
  expect(statementFor(getCategoryRule('phones'))).toBe(PROOF_STATEMENT);
  expect(statementFor(getCategoryRule('packaged_food'))).toBe(PROOF_STATEMENT);
  expect(statementFor(getCategoryRule('clothing'))).toBeUndefined();
});

test('closed and banned categories cannot be picked', () => {
  const byId = (id: string) => CATEGORY_RULES.find((r) => r.id === id)!;
  expect(pickable(byId('raw_produce'))).toBe(true);
  expect(pickable(byId('livestock'))).toBe(true);
  expect(pickable(byId('perfume'))).toBe(false);
  expect(pickable(byId('alcohol'))).toBe(false);
});

test('consignment proofs stay off the product form', () => {
  const rule = CATEGORY_RULES.find((r) => r.id === 'livestock')!;
  expect(formProofs(rule).some((r) => r.type === 'VET_MOVEMENT_PERMIT')).toBe(false);
  expect(hasConsignmentProof(rule)).toBe(true);
});

describe('filterPickerGroups', () => {
  test('returns every group for an empty search', () => {
    expect(filterPickerGroups(pickerGroups(), '  ')).toEqual(pickerGroups());
  });
  test('matches category labels across words and drops empty groups', () => {
    const out = filterPickerGroups(pickerGroups(), 'small chops');
    expect(out.map((g) => g.group)).toEqual(['Food and drink']);
    expect(out[0]!.rules.map((r) => r.id)).toContain('cooked_food');
  });
  test('matches the group name too', () => {
    const out = filterPickerGroups(pickerGroups(), 'fashion');
    expect(out).toHaveLength(1);
    expect(out[0]!.rules.length).toBe(pickerGroups().find((g) => g.group === 'Fashion')!.rules.length);
  });
  test('returns nothing for an unknown word', () => {
    expect(filterPickerGroups(pickerGroups(), 'zzzz')).toEqual([]);
  });
});
