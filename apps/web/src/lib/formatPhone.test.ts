import { expect, test } from 'bun:test';
import { formatPhone } from './formatPhone';

test('groups Nigerian numbers and leaves others alone', () => {
  expect(formatPhone('+2348031111111')).toBe('+234 803 111 1111');
  expect(formatPhone('2348031111111')).toBe('+234 803 111 1111');
  expect(formatPhone('+447700900123')).toBe('+447700900123');
});
