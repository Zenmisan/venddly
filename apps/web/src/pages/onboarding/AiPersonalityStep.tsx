import { AI_TONES } from '@venddly/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ChatBubble } from '../../components/ui/ChatBubble';
import { Input } from '../../components/ui/Input';
import { type AiTone, useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { ChoiceChips, StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';

const TONES = AI_TONES;

function greetingFor(tone: AiTone, store: string): string {
  switch (tone) {
    case 'Friendly':
      return `Hi, welcome to ${store}! Yes we do. What are you looking for?`;
    case 'Professional':
      return `Good day, and thank you for contacting ${store}. Yes, we do. How may I help you?`;
    case 'Playful':
      return `Hey there! ${store} is the place for you. Yes we do! What catches your eye?`;
    case 'Pidgin-friendly':
      return `How far! Welcome to ${store}. Yes o, we get am. Wetin you dey find?`;
  }
}

/** Step 7, Figma 13:512. The brief's greeting and chat style live here too. */
export function AiPersonalityStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const [aiName, setAiName] = useState(draft.aiName);
  const [tone, setTone] = useState<AiTone>(draft.tone);
  const store = draft.storeName || 'your store';

  return (
    <StepFrame
      ctx={ctx}
      title="Meet your AI"
      primary={{ label: 'Continue' }}
      onSubmit={() => {
        update({ aiName: aiName.trim(), tone });
        navigate(ctx.nextPath);
      }}
    >
      <Input label="AI name" placeholder="Amaka" value={aiName} onChange={(e) => setAiName(e.target.value)} />
      <ChoiceChips label="How should it sound?" options={TONES} value={tone} onChange={setTone} />
      <section className="flex flex-col gap-4" aria-label="Conversation preview">
        <h2 className="type-subtitle">Conversation preview</h2>
        <ChatBubble sender="buyer">Hello, do you have bags?</ChatBubble>
        <ChatBubble sender="ai" label={aiName.trim() || 'AI assistant'}>
          {greetingFor(tone, store)}
        </ChatBubble>
      </section>
      <p className="type-body-sm text-fg-secondary">Powered by Zinc, the Venddly AI.</p>
    </StepFrame>
  );
}
