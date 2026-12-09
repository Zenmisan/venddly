import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { MIcon } from '../../components/icons/material';
import { copy } from '../../copy/en';
import { useSignOut } from '../../layouts/MerchantLayout';
import { MORE_ITEMS, SIDEBAR_SETUP_ITEMS, SIDEBAR_STORE_ITEMS, SIDEBAR_WALLET_ITEMS, visibleNavItems, type NavItem } from '../../nav/navigation';
import { useActiveStore } from '../../state/StoreContext';
import { useTheme } from '../../theme/useTheme';

/** Phone-only menu for the areas not in the bottom tabs, grouped like VendorMind's sidebar (Store, Setup, Wallet). */
export function MorePage() {
  const { role, store } = useActiveStore();
  const { theme, toggle } = useTheme();
  const signOut = useSignOut();
  const more = new Set(visibleNavItems(MORE_ITEMS, role).map((i) => i.id));
  const groups: Array<[string, readonly NavItem[]]> = [
    ['Store', SIDEBAR_STORE_ITEMS],
    ['Setup', SIDEBAR_SETUP_ITEMS],
    ['Wallet', SIDEBAR_WALLET_ITEMS],
  ];
  const row = { display: 'flex', alignItems: 'center', gap: '0.75rem', minHeight: 52, padding: '0 1rem', textDecoration: 'none', color: 'var(--text)', fontSize: '0.9rem', fontWeight: 600 } as const;

  return (
    <section style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="page-header animate-fade-up">
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>{copy.nav.more}</h1>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Everything else for running your store.</p>
      </div>

      {groups.map(([label, items]) => {
        const shown = items.filter((i) => more.has(i.id));
        if (!shown.length) return null;
        return (
          <div key={label} className="animate-fade-up-1">
            <p style={{ margin: '0 0 0.4rem', padding: '0 0.25rem', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-3)' }}>{label}</p>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {shown.map((item, i) => (
                <Link key={item.id} to={item.path} style={{ ...row, borderTop: i ? '1px solid var(--border-subtle)' : 'none' }}>
                  <item.icon size={20} aria-hidden />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  <ChevronRight size={16} color="var(--text-3)" aria-hidden />
                </Link>
              ))}
            </div>
          </div>
        );
      })}

      <div className="card animate-fade-up-2" style={{ padding: 0, overflow: 'hidden' }}>
        <Link to="/app/settings/account" style={row} aria-label={`Your account: ${store.name}, ${copy.roles[store.role]}`}>
          <span className="vd-avatar" aria-hidden>{store.name.slice(0, 1).toUpperCase()}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{store.name}</span>
            <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 500, color: 'var(--text-3)' }}>Your account · {copy.roles[store.role]}</span>
          </span>
          <ChevronRight size={16} color="var(--text-3)" aria-hidden />
        </Link>
        <button type="button" onClick={toggle} style={{ ...row, width: '100%', background: 'none', border: 'none', borderTop: '1px solid var(--border-subtle)', cursor: 'pointer', fontFamily: 'inherit' }}>
          {theme === 'dark' ? <MIcon.lightMode size={20} aria-hidden /> : <MIcon.darkMode size={20} aria-hidden />}
          <span style={{ flex: 1, textAlign: 'left' }}>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <button type="button" onClick={() => void signOut()} style={{ ...row, width: '100%', background: 'none', border: 'none', borderTop: '1px solid var(--border-subtle)', cursor: 'pointer', fontFamily: 'inherit', color: '#ef4444' }}>
          <MIcon.logout size={20} aria-hidden />
          <span style={{ flex: 1, textAlign: 'left' }}>Sign out</span>
        </button>
      </div>
    </section>
  );
}
