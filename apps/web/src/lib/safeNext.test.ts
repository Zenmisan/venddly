import { expect, test } from 'bun:test';
import { safeNext } from './safeNext';

test('allows app and invite paths only', () => {
  expect(safeNext('/app/orders')).toBe('/app/orders');
  expect(safeNext('/app')).toBe('/app');
  expect(safeNext('/invite/inv_123')).toBe('/invite/inv_123');
});

test('rejects anything that could leave the site or is not a known area', () => {
  expect(safeNext(null)).toBeNull();
  expect(safeNext('')).toBeNull();
  expect(safeNext('//evil.com/app')).toBeNull();
  expect(safeNext('https://evil.com')).toBeNull();
  expect(safeNext('/application')).toBeNull();
  expect(safeNext('/\\evil.com')).toBeNull();
  expect(safeNext('/login')).toBeNull();
});
