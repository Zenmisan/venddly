import { describe, expect, test } from 'bun:test';
import {
  normalizeNigerianPhone,
  parseNairaToKobo,
  validateAccountNumber,
  validateCreateAccount,
  validateStoreProfile,
} from './validate';

describe('normalizeNigerianPhone', () => {
  test('accepts local and international forms', () => {
    expect(normalizeNigerianPhone('0803 000 0000')).toBe('+2348030000000');
    expect(normalizeNigerianPhone('+234 803 000 0000')).toBe('+2348030000000');
    expect(normalizeNigerianPhone('2348030000000')).toBe('+2348030000000');
  });

  test('rejects numbers that are not Nigerian mobiles', () => {
    expect(normalizeNigerianPhone('12345')).toBeNull();
    expect(normalizeNigerianPhone('0603 000 0000')).toBeNull();
  });
});

describe('validateCreateAccount', () => {
  const ok = { name: 'Cee Okafor', email: 'cee@example.com', phone: '08030000000', password: 'longenough' };

  test('valid input has no errors', () => {
    expect(validateCreateAccount(ok)).toEqual({});
  });

  test('each field explains what to fix', () => {
    const errors = validateCreateAccount({ name: ' ', email: 'cee@', phone: '123', password: 'short' });
    expect(errors.name).toBe('Enter your name.');
    expect(errors.email).toBe('Enter a valid email address.');
    expect(errors.phone).toBe('Enter a Nigerian mobile number, like 0803 000 0000.');
    expect(errors.password).toBe('Use at least 8 characters.');
  });
});

describe('validateStoreProfile', () => {
  test('store name is needed; the rest is optional', () => {
    expect(validateStoreProfile({ storeName: '', aiName: '', deliveryAreas: '' }).storeName).toBe('Enter your store name.');
    expect(validateStoreProfile({ storeName: 'Mama Cee Kitchen', aiName: '', deliveryAreas: '' })).toEqual({});
  });
});

describe('parseNairaToKobo', () => {
  test('reads naira with commas and returns integer kobo', () => {
    expect(parseNairaToKobo('18,500')).toBe(1_850_000);
    expect(parseNairaToKobo('₦2,000.50')).toBe(200_050);
  });

  test('rejects empty, zero and nonsense', () => {
    expect(parseNairaToKobo('')).toBeNull();
    expect(parseNairaToKobo('0')).toBeNull();
    expect(parseNairaToKobo('abc')).toBeNull();
    expect(parseNairaToKobo('1.234')).toBeNull();
  });
});

describe('validateAccountNumber', () => {
  test('NUBAN is exactly 10 digits', () => {
    expect(validateAccountNumber('0123456789')).toBeUndefined();
    expect(validateAccountNumber('012345678')).toBe('Account numbers have 10 digits.');
    expect(validateAccountNumber('01234567ab')).toBe('Account numbers have 10 digits.');
  });
});
