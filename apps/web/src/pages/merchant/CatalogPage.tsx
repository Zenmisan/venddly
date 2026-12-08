import { formatNairaFromKobo } from '@venddly/shared';
import { Package, Search } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Link } from 'react-router';
import { ChevronRightIcon } from '../../components/icons/TabIcons';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClass } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { stockView } from '../../features/catalog/catalogModel';
import { useProducts } from '../../features/catalog/useCatalog';

/** Catalog list: Figma "Venddly Mobile · Catalog" (27:2276), "Venddly Web · Catalog" (27:1621), "No products" (29:1729, 29:2589). */
export function CatalogPage() {
  const [q, setQ] = useState('');
  const { data, isPending, isError, refetch } = useProducts(q.trim());
  const items = data?.items ?? [];
  const empty = !isPending && !isError && items.length === 0 && !q.trim();

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="type-display">Catalog</h1>
          <p className="type-body-sm hidden text-fg-secondary lg:block">Manage the products your AI can sell and see what's in stock.</p>
        </div>
        {!empty && (
          <Link to="/app/catalog/new" className={buttonClass()}>
            Add product
          </Link>
        )}
      </header>

      {empty ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-line bg-surface p-6 lg:max-w-xl">
          <div className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
              <Package className="size-5" strokeWidth={1.5} aria-hidden />
            </span>
            <Badge tone="accent">Catalog</Badge>
          </div>
          <p className="type-title">No products yet</p>
          <p className="type-body-sm text-fg-secondary">Add what you sell so your AI can answer prices and take orders.</p>
          <Link to="/app/catalog/new" className={buttonClass()}>
            Add product
          </Link>
        </div>
      ) : (
        <section className="flex flex-col gap-3 lg:rounded-lg lg:border lg:border-line lg:bg-surface lg:p-5">
          <label className="flex items-center gap-2 rounded-md bg-subtle px-4 py-3 lg:max-w-xs lg:py-2">
            <Search className="size-4 text-fg-secondary" strokeWidth={1.5} aria-hidden />
            <span className="sr-only">Search products</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products"
              className="type-body-sm min-w-0 flex-1 bg-transparent outline-none placeholder:text-fg-secondary"
            />
          </label>

          {isPending ? (
            <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 lg:border-0 lg:p-0" aria-busy>
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-start gap-2 rounded-lg border border-line bg-surface p-4">
              <p className="type-label">We could not load your products.</p>
              <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="type-body-sm text-fg-secondary">No products match "{q}".</p>
          ) : (
            <>
              {/* Phone */}
              <ul className="flex flex-col rounded-lg border border-line bg-surface p-4 lg:hidden">
                {items.map((p, i) => {
                  const s = stockView(p);
                  return (
                    <Fragment key={p.id}>
                      {i > 0 && <li aria-hidden className="my-1 h-px bg-line" />}
                      <li>
                        <Link to={`/app/catalog/${p.id}`} className="flex items-center gap-2 py-2">
                          <span className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="type-label truncate">{p.name}</span>
                            <span className="type-body-sm text-fg-secondary">{formatNairaFromKobo(p.priceKobo)}</span>
                          </span>
                          <Badge tone={s.tone === 'success' ? 'success' : s.tone}>{s.left}</Badge>
                          <ChevronRightIcon className="shrink-0 text-fg-secondary" aria-hidden />
                        </Link>
                      </li>
                    </Fragment>
                  );
                })}
              </ul>
              {/* Desktop */}
              <table className="hidden w-full lg:table">
                <thead>
                  <tr className="type-caption border-y border-line text-left uppercase text-fg-secondary">
                    <th className="py-3 font-normal">Product</th>
                    <th className="w-36 py-3 font-normal">Price</th>
                    <th className="w-36 py-3 font-normal">Inventory</th>
                    <th className="w-28 py-3 font-normal">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => {
                    const s = stockView(p);
                    return (
                      <tr key={p.id} className="border-b border-line last:border-0 hover:bg-subtle">
                        <td className="py-3">
                          <Link to={`/app/catalog/${p.id}`} className="type-label hover:underline">
                            {p.name}
                          </Link>
                        </td>
                        <td className="type-body-sm py-3">{formatNairaFromKobo(p.priceKobo)}</td>
                        <td className="type-body-sm py-3 text-fg-secondary">{s.inventory}</td>
                        <td className="py-3">
                          <Badge tone={s.tone}>{s.status}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </section>
      )}
    </div>
  );
}
