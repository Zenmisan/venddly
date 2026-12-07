import { Link, NavLink, Outlet } from 'react-router';
import { Logo } from '../components/brand/Logo';
import { buttonClass } from '../components/ui/Button';
import { cn } from '../lib/cn';

const LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/pricing', label: 'Pricing' },
];

const FOOTER = [
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/help', label: 'Help center' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
];

/** Marketing site shell. Content comes from the Figma marketing pages in a later milestone. */
export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link to="/" aria-label="Venddly home">
            <Logo />
          </Link>
          <nav aria-label="Site" className="hidden flex-1 gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) => cn('rounded-lg px-3 py-2 text-fg-secondary hover:text-fg', isActive && 'text-fg')}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/login" className="hidden px-3 py-2 font-medium text-fg-secondary hover:text-fg sm:block">
              Log in
            </Link>
            <Link to="/signup" className={buttonClass({ size: 'sm' })}>
              Get started
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <nav aria-label="Footer" className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-fg-secondary">
          {FOOTER.map((l) => (
            <Link key={l.to} to={l.to} className="hover:text-fg">
              {l.label}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}
