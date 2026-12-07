import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type ChatSender = 'buyer' | 'ai' | 'merchant';

// Figma Design System > Chat bubble (node 2:50): Buyer, AI, Merchant.
const styles: Record<ChatSender, string> = {
  buyer: 'self-start border border-line bg-surface',
  ai: 'self-end bg-accent-subtle',
  merchant: 'self-end border border-line bg-subtle',
};

const defaultLabels: Record<ChatSender, string> = { buyer: 'Customer', ai: 'AI assistant', merchant: 'You' };

export interface ChatBubbleProps {
  sender: ChatSender;
  children: ReactNode;
  /** Overrides the default sender label, e.g. the store AI's own name. */
  label?: string;
  className?: string;
}

export function ChatBubble({ sender, children, label, className }: ChatBubbleProps) {
  return (
    <div className={cn('flex w-fit max-w-[280px] flex-col gap-1 rounded-lg p-3', styles[sender], className)}>
      <p className="type-caption text-fg-secondary">{label ?? defaultLabels[sender]}</p>
      <div className="type-body-sm whitespace-pre-wrap break-words text-fg">{children}</div>
    </div>
  );
}
