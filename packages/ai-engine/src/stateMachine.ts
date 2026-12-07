import type { ChatMode, ConversationState } from '@venddly/shared';

export interface InboundStateInput {
  text: string;
  currentState: ConversationState;
  chatMode: ChatMode;
  storeName: string;
  customGreeting?: string | null;
  aiAllowedByBilling: boolean;
  isIgnoredContact: boolean;
  isAiPaused: boolean;
  awayMessageEnabled: boolean;
  awayMessageText?: string | null;
  awayMessageAlreadySent: boolean;
}

export type InboundStateAction =
  | { action: 'SILENT_IGNORE'; nextState: ConversationState; suggestIgnoreContact?: boolean }
  | { action: 'SEND_STATIC_REPLY'; nextState: ConversationState; replyText: string; markAwaySent?: boolean }
  | { action: 'INVOKE_AI_AGENT'; nextState: 'BUSINESS_ACTIVE'; prependGreeting?: string };

const BUSINESS_INTENT_KEYWORDS = [
  'how much',
  'price',
  'cost',
  'order',
  'buy',
  'deliver',
  'delivery',
  'available',
  'in stock',
  'menu',
  'catalog',
  'catalogue',
  'picture',
  'photo',
  'sample',
  'size',
  'color',
  'colour',
  'pay',
  'account number',
  'transfer',
  'shop',
  'book',
  'booking',
  'cake',
  'wig',
  'shoe',
  'dress',
  'abeg',
];

const PERSONAL_CHITCHAT_KEYWORDS = [
  'personal',
  'church',
  'family',
  'mum',
  'mom',
  'dad',
  'brother',
  'sister',
  'how far guy',
  'you dey house',
  'call me',
  'happy sunday',
  'happy birthday',
];

export function hasClearBuyingIntent(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return BUSINESS_INTENT_KEYWORDS.some((kw) => normalized.includes(kw));
}

export function looksClearlyPersonal(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return PERSONAL_CHITCHAT_KEYWORDS.some((kw) => normalized.includes(kw));
}

export function buildDefaultPreGreeting(storeName: string, customGreeting?: string | null): string {
  if (customGreeting && customGreeting.trim().length > 0) {
    return customGreeting.trim();
  }
  return `Hello! This is ${storeName}'s automated AI assistant. Are you messaging about an order, or is this a personal chat? Reply 1 for the shop, 2 for personal.`;
}

/**
 * Deterministic conversation state machine implementing:
 * - Ignored contacts & manual pause guardrails ($0 LLM cost)
 * - Buyer STOP opt-out (Legal Pack Part 6)
 * - AI-off + optional merchant plain-text Away Message (sent once per chat)
 * - Two-step greeting supporting both "1"/"2" AND natural buying/personal replies
 */
export function evaluateConversationState(input: InboundStateInput): InboundStateAction {
  const trimmed = input.text.trim();
  const lower = trimmed.toLowerCase();

  // 1. Absolute guardrails ($0 cost)
  if (input.isIgnoredContact || input.currentState === 'PERSONAL' || input.currentState === 'OPTED_OUT') {
    return { action: 'SILENT_IGNORE', nextState: input.currentState };
  }

  // 2. Buyer STOP opt-out (Legal Pack Part 6B)
  if (lower === 'stop' || lower === 'unsubscribe') {
    return {
      action: 'SEND_STATIC_REPLY',
      nextState: 'OPTED_OUT',
      replyText: 'You have opted out of automated replies. A human from the store can still message you directly if needed.',
    };
  }

  // 3. Human takeover or merchant manual phone reply pause
  if (input.isAiPaused || input.currentState === 'PAUSED' || input.currentState === 'HANDOFF') {
    return { action: 'SILENT_IGNORE', nextState: input.currentState };
  }

  // 4. Billing / Plan AI-off rule: AI turns fully off (no stripped-down AI replies).
  //    Optional merchant-written plain-text Away Message is sent once per chat.
  if (!input.aiAllowedByBilling) {
    if (input.awayMessageEnabled && !input.awayMessageAlreadySent) {
      return {
        action: 'SEND_STATIC_REPLY',
        nextState: input.currentState,
        replyText: input.awayMessageText?.trim() || 'Hi, we are away right now. We will reply soon.',
        markAwaySent: true,
      };
    }
    return { action: 'SILENT_IGNORE', nextState: input.currentState };
  }

  // 5. Already an active business conversation
  if (input.currentState === 'BUSINESS_ACTIVE') {
    return { action: 'INVOKE_AI_AGENT', nextState: 'BUSINESS_ACTIVE' };
  }

  // 6. Resolving AWAITING_INTENT (Step 2 of the two-step greeting)
  if (input.currentState === 'AWAITING_INTENT') {
    if (lower === '2' || looksClearlyPersonal(lower)) {
      return {
        action: 'SILENT_IGNORE',
        nextState: 'PERSONAL',
        suggestIgnoreContact: true,
      };
    }
    // Reply "1" or any natural buying/store inquiry transitions straight into BUSINESS_ACTIVE
    return { action: 'INVOKE_AI_AGENT', nextState: 'BUSINESS_ACTIVE' };
  }

  // 7. Brand new conversation (`NEW`)
  if (input.chatMode === 'DEDICATED_LINE') {
    return { action: 'INVOKE_AI_AGENT', nextState: 'BUSINESS_ACTIVE' };
  }

  if (input.chatMode === 'STRICT_BUSINESS') {
    if (hasClearBuyingIntent(lower)) {
      return { action: 'INVOKE_AI_AGENT', nextState: 'BUSINESS_ACTIVE' };
    }
    return { action: 'SILENT_IGNORE', nextState: 'NEW' };
  }

  // Default: SMART_AUTO
  if (hasClearBuyingIntent(lower)) {
    return {
      action: 'INVOKE_AI_AGENT',
      nextState: 'BUSINESS_ACTIVE',
      prependGreeting: input.customGreeting?.trim() || undefined,
    };
  }

  if (looksClearlyPersonal(lower)) {
    return {
      action: 'SILENT_IGNORE',
      nextState: 'PERSONAL',
      suggestIgnoreContact: true,
    };
  }

  // Ambiguous first greeting ("Hi", "Hello", "Good morning") -> static pre-greeting ($0 LLM cost)
  return {
    action: 'SEND_STATIC_REPLY',
    nextState: 'AWAITING_INTENT',
    replyText: buildDefaultPreGreeting(input.storeName, input.customGreeting),
  };
}
