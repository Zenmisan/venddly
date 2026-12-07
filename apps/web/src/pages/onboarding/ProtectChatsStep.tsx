import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Checkbox } from '../../components/ui/Checkbox';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { NoteCard, StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';
import { CONSENTS } from '../../legal/consents';
import { legalPath } from '../../legal/documents';
import { recordConsents } from '../../legal/recordConsents';

/**
 * Step 4, from the Figma "Contact sync" screen (13:463): the brief's "Protect personal chats".
 * Legal Pack Part 8: the note sits above the button and the tick box is required before syncing.
 */
export function ProtectChatsStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(draft.contactsSynced);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setError(allowed ? undefined : 'Tick the box to confirm before syncing.');
    setFormError(undefined);
    if (!allowed) return;
    setSaving(true);
    try {
      await recordConsents('contactSync', draft.storeId);
      update({ contactsSynced: true });
      navigate(ctx.nextPath);
    } catch {
      setFormError('We could not save your confirmation. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Protect your personal chats"
      subtitle="Sync saved contacts so the AI knows which chats to leave alone."
      primary={{ label: 'Sync contacts', loading: saving }}
      onSubmit={() => void submit()}
      secondary={{ label: 'Skip for now', to: ctx.nextPath }}
    >
      {formError && <Banner tone="danger" title={formError} />}
      <NoteCard title="What we read">
        <ul className="flex flex-col gap-2 text-fg-secondary">
          <li>Names and phone numbers only</li>
          <li>Never the messages in personal chats</li>
          <li>You can mark any chat personal later</li>
        </ul>
      </NoteCard>
      <NoteCard title="If you skip" tone="subtle">
        The AI may reply to anyone who messages you. Set up a safe list instead before going live.
      </NoteCard>
      <p className="type-body-sm text-fg-secondary">
        {CONSENTS.contactSync.note}{' '}
        <Link to={legalPath('data-processing')} target="_blank" rel="noopener" className="text-accent underline underline-offset-2">
          How contact sync works
        </Link>
      </p>
      <Checkbox checked={allowed} onChange={(e) => setAllowed(e.target.checked)} error={error} label={CONSENTS.contactSync.wording} />
    </StepFrame>
  );
}
