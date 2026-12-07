import { Link } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Checkbox } from '../../components/ui/Checkbox';
import { CONSENTS } from '../../legal/consents';
import { legalPath } from '../../legal/documents';
import { recordConsents } from '../../legal/recordConsents';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { MOCK_BANKS, mockResolveAccountName } from '../../features/onboarding/mockServices';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { NoteCard, StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';
import { validateAccountNumber } from '../../features/onboarding/validate';

/**
 * Step 8, Figma 13:537. Skippable (Skip top right): Home's setup card asks again later.
 * Bank list and name lookup are mocked until api_requests.md #3 lands.
 */
export function PayoutStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const [bankCode, setBankCode] = useState(draft.bankCode);
  const [accountNumber, setAccountNumber] = useState(draft.accountNumber);
  const [accountName, setAccountName] = useState(draft.accountName);
  const [checking, setChecking] = useState(false);
  const [errors, setErrors] = useState<{ bank?: string; account?: string; agree?: string }>({});
  const [agreed, setAgreed] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const lookUp = async (bank: string, number: string) => {
    setAccountName('');
    if (!bank || validateAccountNumber(number)) return;
    setChecking(true);
    try {
      setAccountName(await mockResolveAccountName(draft.storeName));
    } finally {
      setChecking(false);
    }
  };

  const submit = async () => {
    const next = {
      bank: bankCode ? undefined : 'Choose your bank.',
      account: validateAccountNumber(accountNumber),
      agree: agreed ? undefined : 'Tick the box to agree before you continue.',
    };
    setErrors(next);
    setFormError(undefined);
    if (next.bank || next.account || next.agree || !accountName) return;
    setSaving(true);
    try {
      await recordConsents('bankAccount', draft.storeId);
      update({ bankCode, accountNumber, accountName });
      navigate(ctx.nextPath);
    } catch {
      setFormError('We could not save your agreement. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Set up payouts"
      subtitle="Customers pay through Paystack. Add the bank account you want to use for payouts."
      primary={{ label: 'Continue', loading: checking || saving }}
      onSubmit={() => void submit()}
    >
      {formError && <Banner tone="danger" title={formError} />}
      <Select
        label="Bank"
        value={bankCode}
        error={errors.bank}
        onChange={(e) => {
          setBankCode(e.target.value);
          void lookUp(e.target.value, accountNumber);
        }}
      >
        <option value="" disabled>
          Choose your bank
        </option>
        {MOCK_BANKS.map((b) => (
          <option key={b.code} value={b.code}>
            {b.name}
          </option>
        ))}
      </Select>
      <Input
        label="Account number"
        inputMode="numeric"
        maxLength={10}
        placeholder="0123456789"
        value={accountNumber}
        error={errors.account}
        hint={checking ? 'Checking the account name...' : undefined}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '');
          setAccountNumber(v);
          void lookUp(bankCode, v);
        }}
      />
      {accountName && (
        <NoteCard tone="success" title="Account verified">
          {accountName}
        </NoteCard>
      )}
      <p className="type-body-sm text-fg-secondary">{CONSENTS.bankAccount.note}</p>
      <Checkbox
        checked={agreed}
        onChange={(e) => setAgreed(e.target.checked)}
        error={errors.agree}
        label={
          <>
            This account is mine, and I agree to the{' '}
            <Link to={legalPath('payments')} target="_blank" rel="noopener" className="text-accent underline underline-offset-2">
              Payments Terms
            </Link>
            , including how refunds and chargebacks are recovered.
          </>
        }
      />
    </StepFrame>
  );
}
