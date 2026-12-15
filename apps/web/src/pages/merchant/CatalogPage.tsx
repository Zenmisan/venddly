import { useQueryClient } from '@tanstack/react-query';
import { formatNairaFromKobo, type ProductWithVariants } from '@venddly/shared';
import { AlertTriangle, CheckCircle, ChevronDown, ChevronUp, Download, Edit, LayoutGrid, List, Package, Plus, RefreshCw, Search, Sparkles, Upload } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../api';
import { bulkImportProducts, catalogKeys, productTemplateUrl } from '../../api/catalog';
import { queryKeys } from '../../api/endpoints';
import { stockView } from '../../features/catalog/catalogModel';
import { catalogAttention } from '../../features/catalog/categoryModel';
import { useProducts } from '../../features/catalog/useCatalog';
import { useActiveStore } from '../../state/StoreContext';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_stock' | 'attention';
type SortField = 'name' | 'price' | 'stock' | 'reserved';

const free = (p: ProductWithVariants) => {
  const rows = p.variants.length > 0 ? p.variants : [p];
  return rows.reduce((s, r) => s + Math.max(0, r.stock - r.reservedStock), 0);
};
const totalStock = (p: ProductWithVariants) => (p.variants.length > 0 ? p.variants : [p]).reduce((s, r) => s + r.stock, 0);
const reserved = (p: ProductWithVariants) => (p.variants.length > 0 ? p.variants : [p]).reduce((s, r) => s + r.reservedStock, 0);
const stockState = (p: ProductWithVariants): Exclude<StockFilter, 'all' | 'attention'> => {
  if (p.isMadeToOrder) return 'in_stock';
  const f = free(p);
  return f <= 0 ? 'out_stock' : f <= p.lowStockThreshold ? 'low_stock' : 'in_stock';
};
const STOCK_COLOR = { in_stock: '#16a34a', low_stock: '#f59e0b', out_stock: '#ef4444' } as const;
const STOCK_BG = { in_stock: 'rgba(22,163,74,0.1)', low_stock: 'rgba(245,158,11,0.1)', out_stock: 'rgba(239,68,68,0.1)' } as const;

/** Catalog "/app/catalog": VendorMind's Products.tsx (stats, toolbar, grid and list views) on Venddly's catalog. */
export function CatalogPage() {
  const { store, role } = useActiveStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [query, setQuery] = useState('');
  const { data, isPending, isError, isFetching, refetch } = useProducts(query.trim());
  const products = data?.items ?? [];
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [lastUpload, setLastUpload] = useState<string | null>(null);
  const canImport = role === 'OWNER' || role === 'INVENTORY_MANAGER';

  const uploadCatalog = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await bulkImportProducts(api, store.id, file);
      const failed = res.failedRows.length;
      setLastUpload(
        `${res.addedCount} ${res.addedCount === 1 ? 'product' : 'products'} added and queued for the AI.` +
          (failed ? ` ${failed} ${failed === 1 ? 'row was' : 'rows were'} skipped (${res.failedRows.slice(0, 3).map((r) => `row ${r.row}: ${r.reason}`).join('; ')}).` : ''),
      );
      await Promise.all([qc.invalidateQueries({ queryKey: catalogKeys.all(store.id) }), qc.invalidateQueries({ queryKey: queryKeys.home(store.id) })]);
    } catch (err) {
      setLastUpload(err instanceof Error && err.message ? err.message : 'Upload failed. Check the file and try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((a) => !a);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };
  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronDown size={11} color="var(--text-3)" />;
    return sortAsc ? <ChevronUp size={11} color="var(--text-2)" /> : <ChevronDown size={11} color="var(--text-2)" />;
  };
  const sortValue = (p: ProductWithVariants): string | number =>
    sortField === 'name' ? p.name.toLowerCase() : sortField === 'price' ? p.priceKobo : sortField === 'stock' ? totalStock(p) : reserved(p);

  const filtered = products
    .filter((p) => stockFilter === 'all' || (stockFilter === 'attention' ? catalogAttention(p) !== null : stockState(p) === stockFilter))
    .sort((a, b) => {
      const av = sortValue(a);
      const bv = sortValue(b);
      const c = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortAsc ? c : -c;
    });

  const inStock = products.filter((p) => stockState(p) === 'in_stock').length;
  const lowStock = products.filter((p) => stockState(p) === 'low_stock').length;
  const aiIndexed = data?.aiIndexedCount;

  return (
    <div>
      {/* Header */}
      <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Catalog</h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Products your AI agent can recommend, sell, and reserve.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={() => void refetch()}>
            <RefreshCw size={13} style={{ animation: isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
            Refresh
          </button>
          <Link className="btn-ghost" to="/app/catalog/new" style={{ textDecoration: 'none' }}>
            <Plus size={13} />
            Add Product
          </Link>
          {canImport && (
            <label className="btn-primary" style={{ cursor: uploading ? 'not-allowed' : 'pointer', opacity: uploading ? 0.6 : 1 }}>
              <Upload size={13} />
              {uploading ? 'Uploading...' : 'Upload Excel'}
              <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => void uploadCatalog(e)} style={{ display: 'none' }} disabled={uploading} />
            </label>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid animate-fade-up-1" style={{ marginBottom: '1.25rem' }}>
        {[
          { label: 'Total products', value: products.length, Icon: Package, color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
          { label: 'In stock', value: inStock, Icon: CheckCircle, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
          { label: 'Low stock', value: lowStock, Icon: AlertTriangle, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
          { label: 'AI-indexed', value: aiIndexed ?? '-', Icon: Sparkles, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-card-icon" style={{ background: s.bg }}>
              <s.Icon size={17} color={s.color} />
            </div>
            <div className="stat-card-value mono">{isPending ? '...' : s.value}</div>
            <div className="stat-card-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <section className="card animate-fade-up-2" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
            <input className="input" type="search" aria-label="Search products" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products..." style={{ paddingLeft: '2.5rem' }} />
          </div>
          {canImport && (
            <a className="badge" href={productTemplateUrl(store.id)} style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8', whiteSpace: 'nowrap', textDecoration: 'none' }}>
              <Download size={12} /> Excel template
            </a>
          )}
          <div style={{ display: 'flex', gap: '0.25rem', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.25rem' }} role="group" aria-label="View">
            {(
              [
                ['grid', LayoutGrid, 'Grid view'],
                ['list', List, 'List view'],
              ] as const
            ).map(([mode, Icon, label]) => (
              <button
                key={mode}
                type="button"
                aria-label={label}
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                style={{ padding: '0.35rem 0.5rem', borderRadius: 6, border: 'none', cursor: 'pointer', background: viewMode === mode ? 'var(--surface)' : 'transparent', color: viewMode === mode ? 'var(--text)' : 'var(--text-3)', boxShadow: viewMode === mode ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', display: 'flex', alignItems: 'center' }}
              >
                <Icon size={14} />
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }} role="group" aria-label="Filter by stock">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'in_stock', label: 'In Stock' },
              { key: 'low_stock', label: 'Low Stock' },
              { key: 'out_stock', label: 'Out of Stock' },
              { key: 'attention', label: `Needs attention (${products.filter((p) => catalogAttention(p)).length})` },
            ] as const
          ).map((f) => (
            <button key={f.key} type="button" aria-pressed={stockFilter === f.key} onClick={() => setStockFilter(f.key)} className={`vd-round-pill${stockFilter === f.key ? ' active' : ''}`}>
              {f.label}
            </button>
          ))}
        </div>
        {lastUpload && <p style={{ margin: '0.75rem 0 0', fontSize: '0.8rem', color: 'var(--text-2)' }} role="status">{lastUpload}</p>}
      </section>

      {/* Product catalog */}
      <div className="animate-fade-up-3">
        {isPending ? (
          <div className="card" style={{ padding: '2rem 1.5rem', display: 'grid', gap: '0.75rem' }} aria-busy>
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 44, borderRadius: 8 }} />)}
          </div>
        ) : isError ? (
          <div className="card empty-state">
            <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.5rem', color: 'var(--text-2)' }}>We could not load your products.</p>
            <button className="btn-secondary btn-sm" onClick={() => void refetch()}>Try again</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon"><Package size={22} color="var(--text-3)" /></div>
            {products.length === 0 && !query ? (
              <>
                <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>No products yet</p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: '0 0 0.75rem' }}>Add what you sell so your AI can answer prices and take orders.</p>
                <Link className="btn-primary btn-sm" to="/app/catalog/new" style={{ textDecoration: 'none' }}>
                  <Plus size={13} /> Add product
                </Link>
              </>
            ) : (
              <>
                <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>No products match this search</p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: 0 }}>Try another product name or stock filter.</p>
              </>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {filtered.map((p) => {
              const state = stockState(p);
              const sv = stockView(p);
              const stockColor = p.isActive ? STOCK_COLOR[state] : 'var(--text-3)';
              return (
                <div key={p.id} className="card vd-product-card" onClick={() => navigate(`/app/catalog/${p.id}`)} style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', position: 'relative', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-2)', border: '1px solid var(--border)', flexShrink: 0, position: 'relative' }}>
                      {p.imageUrls[0] ? <img src={p.imageUrls[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 9 }} /> : p.name.trim().charAt(0).toUpperCase()}
                      <span style={{ position: 'absolute', bottom: -3, right: -3, width: 10, height: 10, borderRadius: '50%', background: stockColor, border: '2px solid var(--surface)' }} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/app/catalog/${p.id}`} onClick={(e) => e.stopPropagation()} style={{ fontWeight: 700, margin: 0, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', color: 'var(--text)', textDecoration: 'none' }}>
                        {p.name}
                      </Link>
                      <p className="mono" style={{ margin: 0, fontWeight: 800, color: 'var(--brand-hover)', fontSize: '0.82rem' }}>{formatNairaFromKobo(p.priceKobo)}</p>
                    </div>
                  </div>
                  {p.description && <p style={{ fontSize: '0.74rem', color: 'var(--text-3)', margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{p.description}</p>}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginTop: 'auto' }}>
                    <span className="badge" style={{ background: p.isActive ? STOCK_BG[state] : 'var(--surface-raised)', color: stockColor, fontSize: '0.7rem' }}>
                      {p.isActive ? (state === 'in_stock' && !p.isMadeToOrder ? `${free(p)} in stock` : sv.left) : 'Hidden'}
                    </span>
                    <AttentionBadge p={p} />
                    <Link className="btn-ghost" to={`/app/catalog/${p.id}/edit`} onClick={(e) => e.stopPropagation()} style={{ padding: '0.3rem', marginLeft: 'auto' }} aria-label={`Edit ${p.name}`}>
                      <Edit size={12} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {(
                      [
                        { key: 'name', label: 'Product' },
                        { key: 'price', label: 'Price' },
                        { key: 'stock', label: 'Stock' },
                        { key: 'reserved', label: 'Reserved' },
                      ] as const
                    ).map((col) => (
                      <th key={col.key} style={{ cursor: 'pointer', userSelect: 'none' }} aria-sort={sortField === col.key ? (sortAsc ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" onClick={() => toggleSort(col.key)} style={{ all: 'unset', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                          {col.label}
                          <SortIcon field={col.key} />
                        </button>
                      </th>
                    ))}
                    <th>Available</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const available = free(p);
                    const sv = stockView(p);
                    return (
                      <tr key={p.id}>
                        <td>
                          <Link to={`/app/catalog/${p.id}`} style={{ fontWeight: 700, margin: 0, color: 'var(--text)', textDecoration: 'none' }}>{p.name}</Link>
                          {p.description && <p style={{ fontSize: '0.75rem', color: 'var(--text-3)', margin: '0.15rem 0 0', maxWidth: 320 }}>{p.description}</p>}
                          <AttentionBadge p={p} block />
                        </td>
                        <td><span className="mono" style={{ fontWeight: 800 }}>{formatNairaFromKobo(p.priceKobo)}</span></td>
                        <td><span className="mono" style={{ color: 'var(--text-2)' }}>{p.isMadeToOrder ? '-' : totalStock(p)}</span></td>
                        <td><span className="mono" style={{ color: '#f59e0b' }}>{reserved(p)}</span></td>
                        <td>
                          <span className="badge" style={{ background: available > 0 || p.isMadeToOrder ? 'rgba(22,163,74,0.1)' : 'rgba(239,68,68,0.1)', color: available > 0 || p.isMadeToOrder ? '#16a34a' : '#ef4444' }}>
                            {p.isMadeToOrder ? 'Made to order' : available}
                          </span>
                        </td>
                        <td>
                          <span className="badge" style={{ background: p.isActive ? STOCK_BG[stockState(p)] : 'var(--surface-raised)', color: p.isActive ? STOCK_COLOR[stockState(p)] : 'var(--text-3)' }}>● {sv.status}</span>
                        </td>
                        <td>
                          <Link className="btn-ghost" to={`/app/catalog/${p.id}/edit`} style={{ padding: '0.4rem' }} aria-label={`Edit ${p.name}`}>
                            <Edit size={13} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const ATTENTION_STYLE = {
  warning: { background: 'rgba(245,158,11,0.12)', color: '#b45309' },
  danger: { background: 'rgba(239,68,68,0.1)', color: '#ef4444' },
  neutral: { background: 'var(--surface-raised)', color: 'var(--text-2)' },
} as const;

/** Why the AI cannot offer this product yet (proof, statement, banned), or that it has no category. */
function AttentionBadge({ p, block }: { p: ProductWithVariants; block?: boolean }) {
  const a = catalogAttention(p);
  if (!a) return null;
  return (
    <span className="badge" style={{ ...ATTENTION_STYLE[a.tone], fontSize: '0.7rem', whiteSpace: 'nowrap', ...(block ? { marginTop: '0.3rem', display: 'inline-block' } : {}) }}>
      {a.label}
    </span>
  );
}
