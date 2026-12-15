import { ImagePlus, X } from 'lucide-react';
import { DetailHeader } from '../../components/vm/DetailHeader';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Switch } from '../../components/ui/Switch';
import { getCategoryRule, type ProofType } from '@venddly/shared';
import { CategorySection, type ProofDraft, type ProofDrafts } from '../../features/catalog/CategorySection';
import { nairaToKobo, validateProduct } from '../../features/catalog/catalogModel';
import { formProofs, fromFieldValues, latestProof, needsNewProof, statementFor, toFieldValues, validateCategoryFields } from '../../features/catalog/categoryModel';
import { useCatalogActions, useProduct, useProofActions, useProofs } from '../../features/catalog/useCatalog';

const MAX_PHOTOS = 5;
const ERROR = 'That did not save. Check your connection and try again.';
const PROOF_FAILED = 'The product is saved, but the proof did not upload. Choose the file and save again.';

/** Add product (Figma 29:1618, web 29:2421), Price required (29:1655), and edit. */
export function ProductFormPage() {
  const { productId } = useParams();
  const { product, isPending } = useProduct(productId);
  if (productId && isPending) return <div aria-busy />;
  if (productId && !product) return <p className="type-body-sm p-4">This product was not found.</p>;
  return <Form key={productId ?? 'new'} initial={product} />;
}

function Form({ initial }: { initial?: ReturnType<typeof useProduct>['product'] }) {
  const navigate = useNavigate();
  const actions = useCatalogActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initial?.name ?? '');
  const [price, setPrice] = useState(initial ? String(initial.priceKobo / 100) : '');
  const [stock, setStock] = useState(initial ? String(initial.stock) : '');
  const [madeToOrder, setMadeToOrder] = useState(initial?.isMadeToOrder ?? false);
  const [active, setActive] = useState(initial?.isActive ?? true);
  const [photos, setPhotos] = useState<string[]>(initial?.imageUrls ?? []);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof validateProduct>>({});
  const [formError, setFormError] = useState<string>();
  const proofsQ = useProofs();
  const proofActions = useProofActions();
  const proofs = proofsQ.data?.items ?? [];
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [fieldValues, setFieldValues] = useState(() => toFieldValues(initial?.categoryFields));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [declared, setDeclared] = useState(false);
  const [declarationError, setDeclarationError] = useState<string>();
  const [drafts, setDrafts] = useState<ProofDrafts>({});
  const location = useLocation();
  const [proofError, setProofError] = useState<string | undefined>((location.state as { proofFailed?: boolean } | null)?.proofFailed ? PROOF_FAILED : undefined);
  const [sendingProof, setSendingProof] = useState(false);
  const rule = getCategoryRule(categoryId);
  /** Only true when the saved product already has this category's statement accepted. */
  const declarationAccepted = Boolean(initial?.declarationAcceptedAt) && initial?.categoryId === categoryId;
  const back = initial ? `/app/catalog/${initial.id}` : '/app/catalog';
  const saving = actions.create.isPending || actions.update.isPending;

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    setFormError(undefined);
    setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) {
        const url = await actions.uploadPhoto(f);
        setPhotos((p) => [...p, url]);
      }
    } catch {
      setFormError('A photo did not upload. Use a JPG, PNG or WebP under 5 MB.');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const e = validateProduct({ name, price, stock });
    setErrors(e);
    const fe = rule ? validateCategoryFields(rule, fieldValues) : {};
    setFieldErrors(fe);
    const de = statementFor(rule) && !declared && !declarationAccepted ? 'Tick this to confirm, or choose another category.' : undefined;
    setDeclarationError(de);
    if (Object.keys(e).length || Object.keys(fe).length || de) return;
    const body = {
      name: name.trim(),
      priceKobo: nairaToKobo(price)!,
      stock: stock.trim() ? Number(stock) : 0,
      isMadeToOrder: madeToOrder,
      imageUrls: photos,
      isActive: active,
      ...(rule ? { categoryId: rule.id, categoryFields: fromFieldValues(rule, fieldValues) } : {}),
      ...(declared && !declarationAccepted ? { acceptDeclaration: true } : {}),
    };
    setFormError(undefined);
    setProofError(undefined);
    let savedId: string;
    try {
      savedId = initial ? (await actions.update.mutateAsync({ id: initial.id, ...body })).product.id : (await actions.create.mutateAsync(body)).product.id;
    } catch {
      setFormError(ERROR);
      return;
    }
    // Proofs need the product id, so they go up after the product is saved.
    const toSend = formProofs(rule).filter((req) => drafts[req.type]?.file && needsNewProof(latestProof(proofs, req.oneOf ?? req.type, req.scope, savedId)));
    if (toSend.length) {
      setSendingProof(true);
      try {
        for (const req of toSend) {
          const d = drafts[req.type]!;
          await proofActions.submit(d.file!, {
            productId: req.scope === 'STORE' ? null : savedId,
            type: d.chosenType ?? req.type,
            number: d.number.trim() || null,
            expiresAt: d.expiresAt ? new Date(`${d.expiresAt}T00:00:00Z`).toISOString() : null,
          });
        }
      } catch {
        setSendingProof(false);
        setProofError(PROOF_FAILED);
        if (!initial) navigate(`/app/catalog/${savedId}/edit`, { replace: true, state: { proofFailed: true } });
        return;
      }
      setSendingProof(false);
    }
    navigate(initial ? back : '/app/catalog', { replace: true });
  };

  const availability = (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <p className="type-label">Available to buy</p>
        <Switch checked={active} onChange={setActive} label="Available to buy" />
      </div>
      <p className="type-body-sm text-fg-secondary">Hidden products are never offered by the AI.</p>
    </div>
  );
  const photoBlock = (
    <div className="flex flex-col gap-2">
      <p className="type-label">Product photos</p>
      <p className="type-body-sm text-fg-secondary">Add a product photo to help buyers recognise it.</p>
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {photos.map((url) => (
            <li key={url} className="relative">
              <img src={url} alt="" className="size-16 rounded-md bg-subtle object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => setPhotos((p) => p.filter((x) => x !== url))}
                className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border border-line bg-surface"
              >
                <X className="size-3" strokeWidth={2} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void addPhotos(e.target.files)} />
      {photos.length < MAX_PHOTOS && (
        <Button variant="secondary" className="self-start" loading={uploading} onClick={() => fileRef.current?.click()}>
          <ImagePlus className="size-4" strokeWidth={1.5} aria-hidden /> Add photos
        </Button>
      )}
    </div>
  );

  return (
    <form
      noValidate
      className="vd-subpage"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <DetailHeader
        back={back}
        backLabel={initial ? initial.name : 'Catalog'}
        title={initial ? `Edit ${initial.name}` : 'New product'}
        sub="Save the details your AI uses when customers ask about this product."
      />
      <div className="vd-detail-grid">
        <div className="flex flex-col gap-4">
          {errors.price && Object.keys(errors).length === 1 && (
            <Banner tone="danger" title="Check the price" body="The other fields are kept. Enter a price to save this product." />
          )}
          {formError && <Banner tone="danger" title={formError} />}
          <Card variant="raised" className="flex flex-col gap-3 p-6">
            <h2 className="type-subtitle">Product details</h2>
            <Input label="Name" value={name} error={errors.name} onChange={(e) => setName(e.target.value)} placeholder="Ankara bag" />
            <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
              <Input label="Price (₦)" inputMode="decimal" value={price} error={errors.price} onChange={(e) => setPrice(e.target.value)} placeholder="Enter a price" />
              <Input label="Stock" inputMode="numeric" value={stock} error={errors.stock} onChange={(e) => setStock(e.target.value)} placeholder="10" disabled={madeToOrder} />
            </div>
            <Checkbox label="Made to order (no stock count)" checked={madeToOrder} onChange={(e) => setMadeToOrder(e.target.checked)} />
          </Card>
          <CategorySection
            categoryId={categoryId}
            onCategory={(id) => {
              setCategoryId(id);
              setFieldErrors({});
              setDeclared(false);
              setDeclarationError(undefined);
            }}
            values={fieldValues}
            onValue={(k, v) => setFieldValues((f) => ({ ...f, [k]: v }))}
            fieldErrors={fieldErrors}
            declared={declared}
            onDeclared={setDeclared}
            declarationError={declarationError}
            declarationAccepted={declarationAccepted}
            proofs={proofs}
            drafts={drafts}
            onDraft={(t: ProofType, d: ProofDraft) => setDrafts((x) => ({ ...x, [t]: d }))}
            proofError={proofError}
            productId={initial?.id}
            blockedReason={initial?.categoryId === categoryId ? initial?.blockedReason : null}
          />
        </div>
        <Card className="flex flex-col gap-4 p-5">
          {availability}
          <div className="h-px bg-line" />
          {photoBlock}
        </Card>
      </div>
      <div className="vd-actions vd-screen-footer">
        <Button type="submit" loading={saving || sendingProof}>
          Save product
        </Button>
        <Link to={back} className="btn-ghost" style={{ textDecoration: 'none' }}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
