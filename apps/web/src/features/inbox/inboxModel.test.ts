import { describe, expect, test } from 'bun:test';
import type { ConversationListItem } from './inboxModel';
import { INBOX_FILTERS, chatControl, conversationBadge, previewText, senderView } from './inboxModel';

const base: ConversationListItem = {
  id: 'c1',
  storeId: 's1',
  customerId: 'u1',
  channel: 'WHATSAPP',
  state: 'BUSINESS_ACTIVE',
  aiPausedUntil: null,
  aiPausedReason: null,
  lastMessageAt: '2026-12-07T10:00:00Z',
  customer: { id: 'u1', name: 'Ife', phoneNumber: '+2348030000000', whatsappLid: null },
  lastMessage: null,
  handoffReason: null,
  latestOrder: null,
};

describe('conversationBadge (Figma Inbox list)', () => {
  test('handoff is "Needs you" (warning), whatever the order state', () => {
    expect(conversationBadge({ ...base, state: 'HANDOFF', latestOrder: { status: 'PAID', totalKobo: 1 } })).toEqual({
      label: 'Needs you',
      tone: 'warning',
    });
  });
  test('merchant in control', () => {
    expect(conversationBadge({ ...base, state: 'PAUSED' })).toEqual({ label: 'You are replying', tone: 'warning' });
  });
  test('paid order shows Paid, unpaid order shows Waiting', () => {
    expect(conversationBadge({ ...base, latestOrder: { status: 'PAID', totalKobo: 1 } })).toEqual({ label: 'Paid', tone: 'success' });
    expect(conversationBadge({ ...base, latestOrder: { status: 'PENDING_PAYMENT', totalKobo: 1 } })).toEqual({
      label: 'Waiting',
      tone: 'neutral',
    });
  });
  test('AI handling with no order', () => {
    expect(conversationBadge(base)).toEqual({ label: 'AI', tone: 'accent' });
  });
  test('new chat still waiting for intent', () => {
    expect(conversationBadge({ ...base, state: 'AWAITING_INTENT' })).toEqual({ label: 'New', tone: 'neutral' });
  });
});

describe('filters map to the API filter values', () => {
  test('All, Needs you, AI handling, Paid', () => {
    expect(INBOX_FILTERS.map((f) => [f.label, f.api])).toEqual([
      ['All', 'ALL'],
      ['Needs you', 'NEEDS_YOU'],
      ['AI handling', 'ACTIVE'],
      ['Paid', 'PAID'],
    ]);
  });
});

describe('chatControl: banner and bottom action per state (Figma Chat screens)', () => {
  test('handoff: the AI is waiting for you, Reply myself', () => {
    const c = chatControl({ state: 'HANDOFF', aiPausedReason: null }, 'Chioma');
    expect(c.badge).toEqual({ label: 'Needs you', tone: 'warning' });
    expect(c.banner?.title).toBe('The AI is waiting for you');
    expect(c.action).toBe('reply-myself');
  });
  test('paused by the merchant: you are replying, Resume AI, composer open', () => {
    const c = chatControl({ state: 'PAUSED', aiPausedReason: 'MANUAL_TAKEOVER' }, 'Chioma');
    expect(c.badge.label).toBe('You are replying');
    expect(c.banner?.title).toBe('AI is paused for this chat');
    expect(c.banner?.resume).toBe(true);
    expect(c.action).toBe('compose');
  });
  test('AI active: AI replying, Take over', () => {
    const c = chatControl({ state: 'BUSINESS_ACTIVE', aiPausedReason: null }, 'Chioma');
    expect(c.badge).toEqual({ label: 'AI replying', tone: 'accent' });
    expect(c.banner).toBeNull();
    expect(c.action).toBe('take-over');
  });
  test('personal or opted out: the AI stays quiet and there is nothing to send', () => {
    expect(chatControl({ state: 'PERSONAL', aiPausedReason: null }, 'X').action).toBe('none');
    expect(chatControl({ state: 'OPTED_OUT', aiPausedReason: null }, 'X').action).toBe('none');
  });
});

describe('senderView', () => {
  test('labels and bubble styles', () => {
    expect(senderView('BUYER')).toEqual({ bubble: 'buyer', label: 'Customer' });
    expect(senderView('AI', 'Amaka')).toEqual({ bubble: 'ai', label: 'Amaka' });
    expect(senderView('AI')).toEqual({ bubble: 'ai', label: 'AI assistant' });
    expect(senderView('MERCHANT')).toEqual({ bubble: 'merchant', label: 'You' });
    expect(senderView('SYSTEM')).toEqual({ bubble: 'system', label: '' });
  });
});

describe('previewText', () => {
  test('prefers the needs-you reason, then the last message with an AI prefix', () => {
    expect(previewText({ ...base, handoffReason: 'Asked for a discount' })).toBe('Asked for a discount');
    expect(
      previewText({ ...base, lastMessage: { id: 'm', conversationId: 'c1', sender: 'AI', content: 'Yes, we deliver', mediaUrl: null, mediaType: null, feedback: null, createdAt: '' } }),
    ).toBe('AI: Yes, we deliver');
    expect(previewText(base)).toBe('No messages yet');
  });
});
