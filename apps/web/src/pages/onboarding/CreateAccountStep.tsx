import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { safeNext } from '../../lib/safeNext';
import { signUpWithEmail } from '../../auth/authClient';
import { Banner } from '../../components/ui/Banner';
import { Checkbox } from '../../components/ui/Checkbox';
import { CONSENTS } from '../../legal/consents';
import { legalPath } from '../../legal/documents';
import { recordConsents } from '../../legal/recordConsents';
import { Input } from '../../components/ui/Input';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';
import { type CreateAccountInput, type FieldErrors, validateCreateAccount } from '../../features/onboarding/validate';

/**
 * Step 1, Figma 13:387, plus a phone field (founder, 2026-12-07): collected for information only,
 * never confirmed by code. It fills in the Link WhatsApp step, where linking proves the number.
 * Continue signs up with Neon Auth (live mode); the session cookie then covers every API call.
 */
export function CreateAccountStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [values, setValues] = useState<CreateAccountInput>({ name: draft.name, email: draft.email, phone: draft.phone, password: '' });
  const [errors, setErrors] = useState<FieldErrors<keyof CreateAccountInput>>({});
  const [formError, setFormError] = useState<string>();
  // Legal Pack Part 8: required tick box, plus an optional one that is off by default.
  const [agreed, setAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState<string>();
  const [marketing, setMarketing] = useState(draft.marketingOptIn);
  const [submitting, setSubmitting] = useState(false);
  const set = (k: keyof CreateAccountInput) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const submit = async () => {
    const next = validateCreateAccount(values);
    setErrors(next);
    setFormError(undefined);
    setAgreeError(agreed ? undefined : 'Tick the box to agree before you continue.');
    if (Object.keys(next).length > 0 || !agreed) return;
    setSubmitting(true);
    const result = await signUpWithEmail({ name: values.name.trim(), email: values.email.trim(), password: values.password });
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    try {
      // Signed in now, so the consent log can tie the acceptance to this account.
      await recordConsents('signUp');
    } catch {
      setFormError('Your account was created, but we could not save your agreement. Tap Continue to try again.');
      return;
    }
    update({ name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(), marketingOptIn: marketing });
    // Invited teammates go back to their invite instead of creating a store.
    navigate(safeNext(params.get('next')) ?? ctx.nextPath);
  };

  return (
    <StepFrame ctx={ctx} title="Create your account" primary={{ label: 'Continue', loading: submitting }} onSubmit={() => void submit()}>
      {formError && <Banner tone="danger" title={formError} />}
      <Input label="Your name" placeholder="Cee Okafor" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />
      <Input label="Email" type="email" placeholder="cee@example.com" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />
      <Input
        label="Phone number"
        type="tel"
        inputMode="tel"
        placeholder="0803 000 0000"
        autoComplete="tel"
        hint="The WhatsApp number you sell on. You will link it in a later step."
        value={values.phone}
        onChange={set('phone')}
        error={errors.phone}
      />
      <Input
        label="Password"
        type="password"
        placeholder="At least 8 characters"
        autoComplete="new-password"
        value={values.password}
        onChange={set('password')}
        error={errors.password}
      />
      <p className="type-body-sm text-fg-secondary">
        Please note: section 12 of the <DocLink to={legalPath('terms')}>Terms of Service</DocLink> limits what Venddly
        has to pay you if something goes wrong. Read it before you agree.
      </p>
      <Checkbox
        checked={agreed}
        onChange={(e) => setAgreed(e.target.checked)}
        error={agreeError}
        label={
          <>
            I agree to the <DocLink to={legalPath('terms')}>Terms of Service</DocLink>, the{' '}
            <DocLink to={legalPath('payments')}>Payments Terms</DocLink>, the{' '}
            <DocLink to={legalPath('acceptable-use')}>Acceptable Use Policy</DocLink> and the{' '}
            <DocLink to={legalPath('privacy')}>Privacy Policy</DocLink>.
          </>
        }
      />
      <Checkbox checked={marketing} onChange={(e) => setMarketing(e.target.checked)} label={CONSENTS.marketing.wording} />
    </StepFrame>
  );
}

function DocLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} target="_blank" rel="noopener" className="text-link underline underline-offset-2">
      {children}
    </Link>
  );
}
