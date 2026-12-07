import { formatNairaFromKobo } from '@venddly/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { NoteCard, StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';
import { parseNairaToKobo } from '../../features/onboarding/validate';

/** Step 6, Figma 13:486. Photos and stock come with the full product form in Catalog. */
export function ProductsStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [errors, setErrors] = useState<{ name?: string; price?: string }>({});

  const add = () => {
    const priceKobo = parseNairaToKobo(price);
    const next = {
      name: name.trim() ? undefined : 'Enter a product name.',
      price: priceKobo ? undefined : 'Enter a price, like 18,500.',
    };
    setErrors(next);
    if (next.name || next.price || !priceKobo) return false;
    update({ products: [...draft.products, { name: name.trim(), priceKobo }] });
    setName('');
    setPrice('');
    return true;
  };

  const submit = () => {
    // A filled-in form counts: add it before moving on.
    if ((name || price) && !add()) return;
    navigate(ctx.nextPath);
  };

  return (
    <StepFrame
      ctx={ctx}
      title="Add your first products"
      subtitle="Add a few now. You can add more or import a spreadsheet later."
      primary={{ label: 'Continue' }}
      onSubmit={submit}
      secondary={{ label: 'Import from a spreadsheet', to: '/app/catalog/upload' }}
    >
      <Input label="Product name" placeholder="Ankara bag" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Input label="Price (₦)" inputMode="decimal" placeholder="18,500" value={price} onChange={(e) => setPrice(e.target.value)} error={errors.price} />
      <Button type="button" variant="secondary" className="w-full" onClick={add}>
        Add product
      </Button>
      {draft.products.length > 0 && (
        <NoteCard title="Products added">
          <ul className="flex flex-col gap-3">
            {draft.products.map((p, i) => (
              <li key={`${p.name}-${i}`} className="flex items-center gap-3 py-1">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="type-label truncate">{p.name}</span>
                  <span className="type-body-sm text-fg-secondary">{formatNairaFromKobo(p.priceKobo)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="type-label mt-1 text-accent">{draft.products.length} added</p>
        </NoteCard>
      )}
    </StepFrame>
  );
}
