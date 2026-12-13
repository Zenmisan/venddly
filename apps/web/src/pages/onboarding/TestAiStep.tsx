import { useState } from 'react';
import { API_MODE, api } from '../../api';
import { sendSandboxMessage } from '../../api/sandbox';
import { Banner } from '../../components/ui/Banner';
import { ChatBubble } from '../../components/ui/ChatBubble';
import { mockPracticeReply } from '../../features/onboarding/mockServices';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { StepFrame } from '../../features/onboarding/StepFrame';
import { stepPath, type StepContext } from '../../features/onboarding/steps';

interface Line {
  sender: 'buyer' | 'ai';
  text: string;
}

/**
 * Step 9, Figma 13:556. Live: the store's real AI answers through POST /stores/:storeId/ai/sandbox.
 * Sample-data mode answers in the browser. Practice only either way: nothing goes out on WhatsApp.
 */
export function TestAiStep({ ctx }: { ctx: StepContext }) {
  const { draft } = useOnboardingDraft();
  const [lines, setLines] = useState<Line[]>([]);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const send = async () => {
    const text = message.trim();
    if (!text || pending) return;
    setMessage('');
    setError(undefined);
    const history = lines.map((l) => ({ role: l.sender === 'buyer' ? ('user' as const) : ('assistant' as const), content: l.text }));
    setLines((l) => [...l, { sender: 'buyer', text }]);

    if (API_MODE === 'mock') {
      setLines((l) => [...l, { sender: 'ai', text: mockPracticeReply(text, draft.products) }]);
      return;
    }
    if (!draft.storeId) {
      setError('Finish your store profile first, then come back to test your AI.');
      return;
    }
    setPending(true);
    try {
      const { reply } = await sendSandboxMessage(api, draft.storeId, text, history);
      setLines((l) => [...l, { sender: 'ai', text: reply }]);
    } catch {
      setError('Your AI could not answer just now. Try sending that again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Test your AI"
      subtitle="Try a customer question and see how your AI answers."
      primary={{ label: 'Continue to launch review', to: ctx.nextPath }}
      secondary={{ label: 'Change AI settings', to: stepPath('ai-personality') }}
    >
      <p className="type-label text-link">Practice only · No messages are sent</p>
      <div className="flex flex-col gap-4" aria-live="polite">
        {lines.map((l, i) => (
          <ChatBubble key={i} sender={l.sender} label={l.sender === 'ai' ? draft.aiName || undefined : undefined}>
            <span style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{l.text}</span>
          </ChatBubble>
        ))}
        {pending && (
          <ChatBubble sender="ai" label={draft.aiName || undefined}>
            <span className="text-fg-secondary">Typing...</span>
          </ChatBubble>
        )}
      </div>
      {error && <Banner tone="danger" title={error} />}
      <div className="flex w-full items-center gap-2 rounded-full bg-subtle py-1 pl-4 pr-1">
        <label htmlFor="practice-message" className="sr-only">
          Message as a customer
        </label>
        <input
          id="practice-message"
          className="type-body h-10 min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-secondary"
          placeholder="Type as a customer"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void send();
            }
          }}
        />
        <button type="button" onClick={() => void send()} className="type-label h-10 rounded-full bg-accent px-4 text-fg-inverse disabled:opacity-50" disabled={!message.trim() || pending}>
          Send
        </button>
      </div>
    </StepFrame>
  );
}
