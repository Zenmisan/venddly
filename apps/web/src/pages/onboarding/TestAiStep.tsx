import { useState } from 'react';
import { ChatBubble } from '../../components/ui/ChatBubble';
import { mockPracticeReply } from '../../features/onboarding/mockServices';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { StepFrame } from '../../features/onboarding/StepFrame';
import { stepPath, type StepContext } from '../../features/onboarding/steps';

interface Line {
  sender: 'buyer' | 'ai';
  text: string;
}

/** Step 9, Figma 13:556. Practice only: replies are made in the browser until the sandbox API exists. */
export function TestAiStep({ ctx }: { ctx: StepContext }) {
  const { draft } = useOnboardingDraft();
  const [lines, setLines] = useState<Line[]>([]);
  const [message, setMessage] = useState('');

  const send = () => {
    const text = message.trim();
    if (!text) return;
    setLines((l) => [...l, { sender: 'buyer', text }, { sender: 'ai', text: mockPracticeReply(text, draft.products) }]);
    setMessage('');
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Test your AI"
      subtitle="Try a customer question and see how your AI answers."
      primary={{ label: 'Continue to launch review', to: ctx.nextPath }}
      secondary={{ label: 'Change AI settings', to: stepPath('ai-personality') }}
    >
      <p className="type-label text-accent">Practice only · No messages are sent</p>
      <div className="flex flex-col gap-4" aria-live="polite">
        {lines.map((l, i) => (
          <ChatBubble key={i} sender={l.sender} label={l.sender === 'ai' ? draft.aiName || undefined : undefined}>
            {l.text}
          </ChatBubble>
        ))}
      </div>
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
              send();
            }
          }}
        />
        <button type="button" onClick={send} className="type-label h-10 rounded-full bg-accent px-4 text-fg-inverse disabled:opacity-50" disabled={!message.trim()}>
          Send
        </button>
      </div>
    </StepFrame>
  );
}
