import { describe, expect, test } from 'bun:test';
import { evaluateConversationState } from './stateMachine';

const baseInput = {
  storeName: 'GlowSkin Lagos',
  chatMode: 'SMART_AUTO' as const,
  aiAllowedByBilling: true,
  isIgnoredContact: false,
  isAiPaused: false,
  awayMessageEnabled: false,
  awayMessageAlreadySent: false,
};

describe('evaluateConversationState (Venddly two-step & guardrails)', () => {
  test('stays silent for ignored contacts', () => {
    const res = evaluateConversationState({
      ...baseInput,
      text: 'How much is body butter?',
      currentState: 'NEW',
      isIgnoredContact: true,
    });
    expect(res.action).toBe('SILENT_IGNORE');
  });

  test('handles buyer STOP opt-out immediately', () => {
    const res = evaluateConversationState({
      ...baseInput,
      text: 'STOP',
      currentState: 'BUSINESS_ACTIVE',
    });
    expect(res.action).toBe('SEND_STATIC_REPLY');
    expect(res.nextState).toBe('OPTED_OUT');
  });

  test('sends static pre-greeting on ambiguous "Hi" at $0 LLM cost', () => {
    const res = evaluateConversationState({
      ...baseInput,
      text: 'Hi',
      currentState: 'NEW',
    });
    expect(res.action).toBe('SEND_STATIC_REPLY');
    expect(res.nextState).toBe('AWAITING_INTENT');
  });

  test('engages AI immediately on clear buying intent without forcing "1"', () => {
    const res = evaluateConversationState({
      ...baseInput,
      text: 'How much is the 24 inch wig?',
      currentState: 'NEW',
    });
    expect(res.action).toBe('INVOKE_AI_AGENT');
    expect(res.nextState).toBe('BUSINESS_ACTIVE');
  });

  test('stands down silently on reply "2" or personal reply in AWAITING_INTENT and suggests ignore', () => {
    const r1 = evaluateConversationState({
      ...baseInput,
      text: '2',
      currentState: 'AWAITING_INTENT',
    });
    expect(r1.action).toBe('SILENT_IGNORE');
    expect(r1.nextState).toBe('PERSONAL');
    expect(r1.action === 'SILENT_IGNORE' && r1.suggestIgnoreContact).toBe(true);

    const r2 = evaluateConversationState({
      ...baseInput,
      text: 'It is Tunde from church, call me later',
      currentState: 'AWAITING_INTENT',
    });
    expect(r2.action).toBe('SILENT_IGNORE');
    expect(r2.nextState).toBe('PERSONAL');
  });

  test('sends optional plain-text Away Message once when AI is off by billing, then stays silent', () => {
    const first = evaluateConversationState({
      ...baseInput,
      text: 'Hello I want to order',
      currentState: 'BUSINESS_ACTIVE',
      aiAllowedByBilling: false,
      awayMessageEnabled: true,
      awayMessageText: 'We are currently offline, will reply shortly.',
      awayMessageAlreadySent: false,
    });
    expect(first.action).toBe('SEND_STATIC_REPLY');
    expect(first.action === 'SEND_STATIC_REPLY' && first.markAwaySent).toBe(true);

    const second = evaluateConversationState({
      ...baseInput,
      text: 'Anyone there?',
      currentState: 'BUSINESS_ACTIVE',
      aiAllowedByBilling: false,
      awayMessageEnabled: true,
      awayMessageText: 'We are currently offline, will reply shortly.',
      awayMessageAlreadySent: true,
    });
    expect(second.action).toBe('SILENT_IGNORE');
  });

  test('includes AI disclosure with HUMAN and STOP options on first reply only (#35)', () => {
    const first = evaluateConversationState({
      ...baseInput,
      text: 'How much is the 24 inch wig?',
      currentState: 'NEW',
      aiDisclosureSent: false,
    });
    expect(first.action).toBe('INVOKE_AI_AGENT');
    if (first.action === 'INVOKE_AI_AGENT') {
      expect(first.prependDisclosure).toContain("GlowSkin Lagos's AI assistant");
      expect(first.prependDisclosure).toContain('HUMAN');
      expect(first.prependDisclosure).toContain('STOP');
    }

    const second = evaluateConversationState({
      ...baseInput,
      text: 'Do you have 26 inch?',
      currentState: 'BUSINESS_ACTIVE',
      aiDisclosureSent: true,
    });
    expect(second.action).toBe('INVOKE_AI_AGENT');
    if (second.action === 'INVOKE_AI_AGENT') {
      expect(second.prependDisclosure).toBeUndefined();
    }
  });

  test('handles HUMAN handoff keyword and START resume after STOP (#36)', () => {
    const handoff = evaluateConversationState({
      ...baseInput,
      text: 'HUMAN',
      currentState: 'BUSINESS_ACTIVE',
      aiDisclosureSent: true,
    });
    expect(handoff.action).toBe('SEND_STATIC_REPLY');
    expect(handoff.nextState).toBe('HANDOFF');
    if (handoff.action === 'SEND_STATIC_REPLY') {
      expect(handoff.triggerHandoff).toBe(true);
    }

    const resumed = evaluateConversationState({
      ...baseInput,
      text: 'START',
      currentState: 'OPTED_OUT',
    });
    expect(resumed.action).toBe('SEND_STATIC_REPLY');
    expect(resumed.nextState).toBe('BUSINESS_ACTIVE');
    if (resumed.action === 'SEND_STATIC_REPLY') {
      expect(resumed.clearOptOut).toBe(true);
    }
  });
});
