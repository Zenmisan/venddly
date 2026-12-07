import type { ConversationState, ConversationSummary, MessageDto, OrderStatus } from '@venddly/shared';
import type { BadgeTone } from '../../components/ui/Badge';

/**
 * Inbox rules, from the Figma Inbox and Chat screens (27:2256, 27:2260, 27:2264, 29:1347).
 * `latestOrder` and `handoffReason` are not in the shared ConversationSummary yet
 * (api_requests #17); without them the list falls back to AI / New.
 */
export interface ConversationListItem extends ConversationSummary {
  latestOrder?: { status: OrderStatus; totalKobo: number } | null;
  handoffReason?: string | null;
}

export interface BadgeView {
  label: string;
  tone: BadgeTone;
}

const PAID_STATUSES: readonly OrderStatus[] = ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export function conversationBadge(c: ConversationListItem): BadgeView {
  if (c.state === 'HANDOFF') return { label: 'Needs you', tone: 'warning' };
  if (c.state === 'PAUSED') return { label: 'You are replying', tone: 'warning' };
  if (c.latestOrder) {
    return PAID_STATUSES.includes(c.latestOrder.status) ? { label: 'Paid', tone: 'success' } : { label: 'Waiting', tone: 'neutral' };
  }
  if (c.state === 'NEW' || c.state === 'AWAITING_INTENT') return { label: 'New', tone: 'neutral' };
  return { label: 'AI', tone: 'accent' };
}

export const INBOX_FILTERS = [
  { id: 'all', label: 'All', api: 'ALL' },
  { id: 'needs-you', label: 'Needs you', api: 'NEEDS_YOU' },
  { id: 'ai', label: 'AI handling', api: 'ACTIVE' },
  { id: 'paid', label: 'Paid', api: 'PAID' },
] as const;
export type InboxFilterId = (typeof INBOX_FILTERS)[number]['id'];

export type ChatAction = 'reply-myself' | 'compose' | 'take-over' | 'none';

export interface ChatControl {
  badge: BadgeView;
  banner: { tone: 'warning' | 'success'; title: string; body: string; resume: boolean } | null;
  action: ChatAction;
}

export function chatControl(c: { state: ConversationState; aiPausedReason: string | null }, customerName: string): ChatControl {
  switch (c.state) {
    case 'HANDOFF':
      return {
        badge: { label: 'Needs you', tone: 'warning' },
        banner: {
          tone: 'warning',
          title: 'The AI is waiting for you',
          body: `${customerName} needs a reply from you. The AI will not answer until you reply or hand the chat back.`,
          resume: false,
        },
        action: 'reply-myself',
      };
    case 'PAUSED':
      return {
        badge: { label: 'You are replying', tone: 'warning' },
        banner: {
          tone: 'warning',
          title: 'AI is paused for this chat',
          body: 'Resume AI when you want it to handle new replies.',
          resume: true,
        },
        action: 'compose',
      };
    case 'PERSONAL':
      return { badge: { label: 'Personal', tone: 'neutral' }, banner: null, action: 'none' };
    case 'OPTED_OUT':
      return { badge: { label: 'Opted out', tone: 'neutral' }, banner: null, action: 'none' };
    default:
      return { badge: { label: 'AI replying', tone: 'accent' }, banner: null, action: 'take-over' };
  }
}

export function senderView(sender: MessageDto['sender'], aiName?: string | null) {
  switch (sender) {
    case 'BUYER':
      return { bubble: 'buyer', label: 'Customer' } as const;
    case 'AI':
      return { bubble: 'ai', label: aiName || 'AI assistant' } as const;
    case 'MERCHANT':
      return { bubble: 'merchant', label: 'You' } as const;
    case 'SYSTEM':
      return { bubble: 'system', label: '' } as const;
  }
}

export function customerName(c: Pick<ConversationListItem, 'customer'>): string {
  return c.customer.name || c.customer.phoneNumber || 'Customer';
}

export function previewText(c: ConversationListItem): string {
  if (c.handoffReason) return c.handoffReason;
  if (!c.lastMessage) return 'No messages yet';
  return c.lastMessage.sender === 'AI' ? `AI: ${c.lastMessage.content}` : c.lastMessage.content;
}
