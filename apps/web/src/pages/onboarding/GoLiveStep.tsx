import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Checkbox } from '../../components/ui/Checkbox';
import { CONSENTS } from '../../legal/consents';
import { recordConsents } from '../../legal/recordConsents';
import { Badge } from '../../components/ui/Badge';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { NoteCard, StepFrame } from '../../features/onboarding/StepFrame';
import { stepPath, type StepContext, type StepSlug } from '../../features/onboarding/steps';

/**
 * Step 10, Figma 13:576. Unfinished items link back to their step; the WhatsApp link is
 * required, so Go live waits for it (Figma "Go live / Setup incomplete", 29:146).
 */
export function GoLiveStep({ ctx }: { ctx: StepContext }) {
  const { draft } = useOnboardingDraft();
  const navigate = useNavigate();
  const items: { label: string; done: boolean; step: StepSlug }[] = [
    { label: 'WhatsApp linked', done: draft.whatsappLinked, step: 'link-whatsapp' },
    { label: 'Products added', done: draft.products.length > 0, step: 'products' },
    { label: 'AI set up', done: Boolean(draft.aiName), step: 'ai-personality' },
    { label: 'Bank account', done: Boolean(draft.accountName), step: 'payout' },
  ];
  const canLaunch = draft.whatsappLinked;
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const goLive = async () => {
    setError(understood ? undefined : 'Tick the box to confirm before going live.');
    setFormError(undefined);
    if (!understood || !canLaunch) return;
    setSaving(true);
    try {
      await recordConsents('goLive', draft.storeId);
      // Go live itself is POST /stores/:id/go-live, wired with the WhatsApp pairing step.
      navigate('/app');
    } catch {
      setFormError('We could not save your confirmation. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Review and go live"
      primary={{ label: 'Go live', disabled: !canLaunch, loading: saving }}
      onSubmit={() => void goLive()}
      secondary={{ label: 'Not yet', to: '/app' }}
    >
      {formError && <Banner tone="danger" title={formError} />}
      <NoteCard title="Launch checklist">
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.label} className="flex items-center gap-3 py-1">
              <span className="type-label flex-1">{item.label}</span>
              {item.done ? (
                <Badge tone="success">Done</Badge>
              ) : (
                <button type="button" onClick={() => navigate(stepPath(item.step))} className="rounded-full">
                  <Badge tone="warning">Finish</Badge>
                </button>
              )}
            </li>
          ))}
        </ul>
      </NoteCard>
      {!canLaunch && (
        <NoteCard tone="subtle" title="Link WhatsApp first">
          Your AI replies through your WhatsApp, so link it before going live.
        </NoteCard>
      )}
      <NoteCard tone="accent" title="What happens when you go live">
        {CONSENTS.goLive.note}
      </NoteCard>
      {canLaunch && (
        <Checkbox checked={understood} onChange={(e) => setUnderstood(e.target.checked)} error={error} label={CONSENTS.goLive.wording} />
      )}
    </StepFrame>
  );
}
