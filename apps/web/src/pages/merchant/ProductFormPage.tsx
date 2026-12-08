import { ArrowLeft, ImagePlus, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Switch } from '../../components/ui/Switch';
import { nairaToKobo, validateProduct } from '../../features/catalog/catalogModel';
import { useCatalogActions, useProduct } from '../../features/catalog/useCatalog';

const MAX_PHOTOS = 5;
const ERROR = 'That did not save. Check your connection and try again.';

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
    if (Object.keys(e).length) return;
    const body = {
      name: name.trim(),
      priceKobo: nairaToKobo(price)!,
      stock: stock.trim() ? Number(stock) : 0,
      isMadeToOrder: madeToOrder,
      imageUrls: photos,
      isActive: active,
    };
    setFormError(undefined);
    try {
      if (initial) await actions.update.mutateAsync({ id: initial.id, ...body });
      else await actions.create.mutateAsync(body);
      navigate(initial ? back : '/app/catalog', { replace: true });
    } catch {
      setFormError(ERROR);
    }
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
      className="flex flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
        <Link to={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">{initial ? 'Edit product' : 'New product'}</p>
      </header>
      <div className="hidden flex-col gap-1 pb-6 lg:flex">
        <h1 className="type-display">{initial ? `Edit ${initial.name}` : 'New product'}</h1>
        <p className="type-body-sm text-fg-secondary">Save the details your AI uses when customers ask about this product.</p>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:p-0">
        <div className="flex flex-col gap-4">
          {errors.price && Object.keys(errors).length === 1 && (
            <Banner tone="danger" title="Check the price" body="The other fields are kept. Enter a price to save this product." />
          )}
          {formError && <Banner tone="danger" title={formError} />}
          <Card className="flex flex-col gap-3 lg:p-5">
            <h2 className="type-title">Product details</h2>
            <Input label="Name" value={name} error={errors.name} onChange={(e) => setName(e.target.value)} placeholder="Ankara bag" />
            <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2">
              <Input label="Price (₦)" inputMode="decimal" value={price} error={errors.price} onChange={(e) => setPrice(e.target.value)} placeholder="Enter a price" />
              <Input label="Stock" inputMode="numeric" value={stock} error={errors.stock} onChange={(e) => setStock(e.target.value)} placeholder="10" disabled={madeToOrder} />
            </div>
            <Checkbox label="Made to order (no stock count)" checked={madeToOrder} onChange={(e) => setMadeToOrder(e.target.checked)} />
          </Card>
          <Card className="lg:hidden">{photoBlock}</Card>
          <div className="rounded-lg bg-accent-subtle p-4 lg:hidden">{availability}</div>
        </div>
        <div className="hidden flex-col gap-4 lg:flex">
          <Card className="flex flex-col gap-4 p-5">
            {availability}
            <div className="h-px bg-line" />
            {photoBlock}
          </Card>
          <div className="flex justify-end gap-2">
            <Link to={back} className="type-button flex min-h-12 items-center px-6 text-accent">
              Cancel
            </Link>
            <Button type="submit" loading={saving}>
              Save product
            </Button>
          </div>
        </div>
      </div>

      <footer className="sticky bottom-0 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
        <Button type="submit" className="w-full" loading={saving}>
          Save product
        </Button>
      </footer>
    </form>
  );
}
