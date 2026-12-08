import { describe, expect, test } from 'bun:test';
import { DEMO_LENGTH, appear, stateAt } from './demoTimeline';

describe('stateAt', () => {
  test('starts on the title card with an empty chat', () => {
    const s = stateAt(0);
    expect(s.scene).toBe('intro');
    expect(s.messages).toHaveLength(0);
  });
  test('shows the AI typing before its first reply, then the reply', () => {
    expect(stateAt(6_000).typing).toBe('ai');
    const s = stateAt(7_000);
    expect(s.typing).toBeNull();
    expect(s.messages.at(-1)!.from).toBe('ai');
  });
  test('the discount goes to the owner, who takes over and replies', () => {
    expect(stateAt(22_000).toast?.title).toMatch(/needs you/);
    expect(stateAt(24_000).merchant.takenOver).toBe(true);
    expect(stateAt(27_500).messages.at(-1)!.from).toBe('owner');
  });
  test('checkout, payment and the paid order', () => {
    expect(stateAt(33_000).phone).toBe('checkout');
    expect(stateAt(37_000).phone).toBe('paid');
    expect(stateAt(37_000).merchant.orderStatus).toBe('PAID');
    expect(stateAt(44_000).merchant.orderStatus).toBe('OUT_FOR_DELIVERY');
    expect(stateAt(47_000).phone).toBe('tracking');
  });
  test('stock is held while the order is being made, and each scene has one caption', () => {
    expect(stateAt(10_000).merchant.held).toBe(0);
    expect(stateAt(13_000).merchant.held).toBe(2);
    for (let t = 3_600; t < DEMO_LENGTH - 5_200; t += 500) expect(stateAt(t).caption).toBeTruthy();
  });
  test('ends on the outro and clamps past the end', () => {
    expect(stateAt(DEMO_LENGTH - 1).scene).toBe('outro');
    expect(stateAt(DEMO_LENGTH + 5_000).scene).toBe('outro');
  });
});

test('appear eases from 0 to 1 and clamps', () => {
  expect(appear(0, 1_000)).toBe(0);
  expect(appear(1_000, 1_000)).toBe(0);
  expect(appear(1_400, 1_000)).toBe(1);
  expect(appear(1_150, 1_000)).toBeGreaterThan(0.4);
});
