import { describe, expect, test } from 'bun:test';
import { DEFAULT_HOURS, buyerFirstMessage, exampleReply, formatTime, hoursSummary, parseHours, validateZone, type Hours } from './settingsModel';

const monSat = (): Hours => ({
  ...DEFAULT_HOURS,
  enabled: true,
  days: Object.fromEntries(
    Object.keys(DEFAULT_HOURS.days).map((d) => [d, { closed: d === 'sun', open: '08:00', close: '20:00' }]),
  ) as Hours['days'],
});

describe('formatTime', () => {
  test('12-hour, no minutes when on the hour', () => {
    expect(formatTime('08:00')).toBe('8am');
    expect(formatTime('20:30')).toBe('8:30pm');
    expect(formatTime('12:00')).toBe('12pm');
    expect(formatTime('00:00')).toBe('12am');
  });
});

describe('hoursSummary', () => {
  test('Figma: Mon to Sat, 8am to 8pm', () => {
    expect(hoursSummary(monSat())).toBe('Mon to Sat, 8am to 8pm');
  });
  test('every day', () => {
    const h = monSat();
    h.days.sun = { closed: false, open: '08:00', close: '20:00' };
    expect(hoursSummary(h)).toBe('Every day, 8am to 8pm');
  });
  test('different times per day', () => {
    const h = monSat();
    h.days.sat = { closed: false, open: '10:00', close: '16:00' };
    expect(hoursSummary(h)).toBe('Different hours each day');
  });
  test('not set', () => {
    expect(hoursSummary({ ...DEFAULT_HOURS, enabled: false })).toBe('Not set. The AI replies at any time.');
  });
  test('all closed', () => {
    const h = monSat();
    for (const d of Object.values(h.days)) d.closed = true;
    expect(hoursSummary(h)).toBe('Closed every day');
  });
});

test('parseHours falls back to defaults for missing or bad data', () => {
  expect(parseHours(null)).toEqual(DEFAULT_HOURS);
  expect(parseHours({ enabled: true })).toEqual({ ...DEFAULT_HOURS, enabled: true });
});

describe('validateZone', () => {
  test('needs a name and a fee', () => {
    expect(validateZone('', '1500')).toEqual({ name: 'Enter the area name.' });
    expect(validateZone('Lekki', '')).toEqual({ fee: 'Enter the delivery fee. Use 0 for free delivery.' });
    expect(validateZone('Lekki', '2,500')).toEqual({});
  });
});

test('exampleReply uses the store name and tone', () => {
  expect(exampleReply({ aiName: 'Amaka', storeName: 'Mama Cee Kitchen', tone: 'Friendly' })).toBe('Hi, welcome to Mama Cee Kitchen! How can I help?');
  expect(exampleReply({ aiName: 'Amaka', storeName: 'Mama Cee Kitchen', tone: 'Professional' })).toBe('Good day, and welcome to Mama Cee Kitchen. I am Amaka. How may I help you?');
  expect(exampleReply({ aiName: 'Amaka', storeName: 'Mama Cee Kitchen', tone: 'Pidgin-friendly' })).toBe('How far! Welcome to Mama Cee Kitchen. Wetin you dey find today?');
});

describe('buyerFirstMessage', () => {
  test('puts the merchant greeting before the AI disclosure', () => {
    const msg = buyerFirstMessage('Bukky Cakes', 'Welcome to Bukky Cakes! What will you like to get?');
    expect(msg.startsWith('Welcome to Bukky Cakes!')).toBe(true);
    expect(msg).toContain("chatting with Bukky Cakes's AI assistant");
    expect(msg).toContain('HUMAN');
    expect(msg).toContain('STOP');
  });
  test('falls back to a branded default greeting', () => {
    expect(buyerFirstMessage('Bukky Cakes', '  ').startsWith('Hello, welcome to Bukky Cakes!')).toBe(true);
  });
  test('never drops the disclosure', () => {
    expect(buyerFirstMessage('ZTS', 'Hi')).toContain("ZTS's AI assistant");
  });
});
