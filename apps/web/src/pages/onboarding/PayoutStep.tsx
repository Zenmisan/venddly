import { useNavigate } from 'react-router';
import { usePayoutForm } from '../../features/money/usePayoutForm';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';

/** Step 8, Figma 13:537. Skippable (Skip top right): Home's setup card asks again later. Live: /banks, resolve, payout-setup. */
export function PayoutStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const form = usePayoutForm({ storeId: draft.storeId, businessName: draft.storeName, initial: { bankCode: draft.bankCode, accountNumber: draft.accountNumber } });

  const submit = async () => {
    if (!(await form.submit())) return;
    update({ bankCode: form.bankCode, accountNumber: form.accountNumber, accountName: form.accountName });
    navigate(ctx.nextPath);
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Set up payouts"
      subtitle="Customers pay through Paystack. Add the bank account you want to use for payouts."
      primary={{ label: 'Continue', loading: form.busy }}
      onSubmit={() => void submit()}
    >
      {form.fields}
    </StepFrame>
  );
}
