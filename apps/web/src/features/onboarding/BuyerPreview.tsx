import { formatNairaFromKobo } from '@venddly/shared';
import { ChatBubble } from '../../components/ui/ChatBubble';
import { exampleReply } from '../settings/settingsModel';
import { useOnboardingDraft } from './OnboardingDraft';

/**
 * Live buyer preview (UI/UX plan, onboarding desktop layout): what a customer sees on WhatsApp,
 * updated as the merchant fills in the store name, AI name, tone and first products.
 */
export function BuyerPreview() {
  const { draft } = useOnboardingDraft();
  const storeName = draft.storeName.trim() || 'your store';
  const product = draft.products[0];
  return (
    <div className="flex flex-col gap-3">
      <p className="type-caption uppercase text-fg-secondary">What customers see</p>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="flex items-center gap-3 border-b border-line bg-accent px-4 py-3 text-fg-inverse">
          <span className="type-label flex size-9 items-center justify-center rounded-full bg-fg-inverse/20">{storeName.slice(0, 1).toUpperCase()}</span>
          <span className="flex flex-col">
            <span className="type-label">{draft.storeName.trim() || 'Your store'}</span>
            <span className="type-caption opacity-80">WhatsApp</span>
          </span>
        </div>
        <div className="flex min-h-80 flex-col gap-2 bg-canvas p-3" aria-live="polite">
          <ChatBubble sender="buyer">Hi, I saw your page. What do you sell?</ChatBubble>
          <ChatBubble sender="ai" label={draft.aiName.trim() || 'AI assistant'}>
            {exampleReply({ aiName: draft.aiName, storeName, tone: draft.tone })}
          </ChatBubble>
          {product && (
            <>
              <ChatBubble sender="buyer">How much is the {product.name.toLowerCase()}?</ChatBubble>
              <ChatBubble sender="ai" label={draft.aiName.trim() || 'AI assistant'}>
                The {product.name.toLowerCase()} is {formatNairaFromKobo(product.priceKobo)}. Want me to send a payment link?
              </ChatBubble>
            </>
          )}
        </div>
      </div>
      <p className="type-caption text-fg-secondary">Updates as you fill in each step.</p>
    </div>
  );
}
