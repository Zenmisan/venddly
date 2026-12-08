import { describe, expect, test } from 'bun:test';
import { barPercents, isAllZero, meterPercents, ringDash } from './chartModel';

describe('barPercents', () => {
  test('scales to the largest value, so the tallest bar is 100%', () => {
    expect(barPercents([0, 50, 100, 25])).toEqual([0, 50, 100, 25]);
    expect(barPercents([2000, 4000])).toEqual([50, 100]);
  });
  test('a small non-zero value still shows a sliver (at least 4%)', () => {
    expect(barPercents([1, 1000])[0]).toBe(4);
  });
  test('all zero or empty gives all zero (no division by zero)', () => {
    expect(barPercents([0, 0, 0])).toEqual([0, 0, 0]);
    expect(barPercents([])).toEqual([]);
  });
  test('negative and non-finite values count as zero', () => {
    expect(barPercents([-5, Number.NaN, 10])).toEqual([0, 0, 100]);
  });
});

describe('meterPercents', () => {
  test('uses the total when given (funnel: share of chats)', () => {
    expect(meterPercents([100, 50, 10], 100)).toEqual([100, 50, 10]);
  });
  test('otherwise scales to the largest item', () => {
    expect(meterPercents([3, 6])).toEqual([50, 100]);
  });
});

describe('isAllZero', () => {
  test('true for empty or all zeros', () => {
    expect(isAllZero([])).toBe(true);
    expect(isAllZero([0, 0])).toBe(true);
    expect(isAllZero([0, 3])).toBe(false);
  });
});

describe('ringDash', () => {
  test('3 of 5 fills 60% of the circle', () => {
    const { circumference, offset } = ringDash(3, 5, 20);
    expect(offset).toBeCloseTo(circumference * 0.4);
  });
  test('clamps over 100% and handles total 0', () => {
    expect(ringDash(9, 5, 20).offset).toBe(0);
    const empty = ringDash(0, 0, 20);
    expect(empty.offset).toBeCloseTo(empty.circumference);
  });
});
