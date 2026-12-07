import { WHAT_YOU_SELL_OPTIONS } from '@venddly/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../../api';
import { ApiError } from '../../api/client';
import { createStore, saveOnboardingStep } from '../../api/endpoints';
import { Banner } from '../../components/ui/Banner';
import { Input } from '../../components/ui/Input';
import { copy } from '../../copy/en';
import { type SellType, useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { ChoiceChips, StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';
import { validateStoreProfile } from '../../features/onboarding/validate';

const SELLS = WHAT_YOU_SELL_OPTIONS;

/** Step 2, Figma 13:420. Required. Continue creates the store (POST /stores) and saves progress. */
export function StoreProfileStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const [storeName, setStoreName] = useState(draft.storeName);
  const [aiName, setAiName] = useState(draft.aiName);
  const [sells, setSells] = useState<SellType>(draft.sells);
  const [deliveryAreas, setDeliveryAreas] = useState(draft.deliveryAreas);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const errors = validateStoreProfile({ storeName, aiName, deliveryAreas });
    setError(errors.storeName);
    setFormError(undefined);
    if (errors.storeName) return;
    setSubmitting(true);
    try {
      // Create the store once; coming back to this step later keeps the same store.
      let storeId = draft.storeId;
      if (!storeId) {
        const { store } = await createStore(api, { name: storeName.trim(), ...(aiName.trim() ? { aiName: aiName.trim() } : {}) });
        storeId = store.id;
      }
      await saveOnboardingStep(api, storeId, 'link-whatsapp');
      update({ storeId, storeName: storeName.trim(), aiName: aiName.trim(), sells, deliveryAreas: deliveryAreas.trim() });
      navigate(ctx.nextPath);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      if (e instanceof ApiError && e.fieldErrors?.name) setError(e.fieldErrors.name[0]);
      else setFormError(e instanceof ApiError ? e.message : copy.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Tell us about your store"
      subtitle="This helps your AI talk like your business. You can change it later."
      primary={{ label: 'Continue', loading: submitting }}
      onSubmit={() => void submit()}
    >
      {formError && <Banner tone="danger" title={formError} />}
      <Input label="Store name" placeholder="Mama Cee Kitchen" value={storeName} onChange={(e) => setStoreName(e.target.value)} error={error} />
      <Input label="What should your AI be called?" placeholder="Amaka from Mama Cee" value={aiName} onChange={(e) => setAiName(e.target.value)} />
      <ChoiceChips label="What do you sell?" options={SELLS} value={sells} onChange={setSells} />
      <Input label="Where do you deliver?" placeholder="Lagos Island, Lekki, Ajah" value={deliveryAreas} onChange={(e) => setDeliveryAreas(e.target.value)} />
    </StepFrame>
  );
}
