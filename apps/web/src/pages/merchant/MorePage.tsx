import { UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { ChevronRightIcon } from '../../components/icons/TabIcons';
import { ThemeToggle } from '../../components/ThemeToggle';
import { copy } from '../../copy/en';
import { MORE_ITEMS, visibleNavItems } from '../../nav/navigation';
import { useActiveStore } from '../../state/StoreContext';

/** Phone-only list of the areas that do not fit in the five bottom tabs. */
export function MorePage() {
  const { role } = useActiveStore();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="type-display">{copy.nav.more}</h1>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
        {visibleNavItems(MORE_ITEMS, role).map((item) => (
          <li key={item.id}>
            <Link to={item.path} className="flex min-h-14 items-center gap-3 px-4 hover:bg-subtle">
              <item.icon className="size-5 text-fg-secondary" strokeWidth={1.5} aria-hidden />
              <span className="type-label flex-1">{item.label}</span>
              <ChevronRightIcon className="text-fg-secondary" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/app/settings/account" className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-surface px-4 hover:bg-subtle">
        <UserRound className="size-5 text-fg-secondary" strokeWidth={1.5} aria-hidden />
        <span className="type-label flex-1">Your account</span>
        <ChevronRightIcon className="text-fg-secondary" aria-hidden />
      </Link>
      <div className="flex min-h-14 items-center justify-between rounded-lg border border-line bg-surface pl-4 pr-1">
        <span className="type-label">Appearance</span>
        <ThemeToggle />
      </div>
    </section>
  );
}
