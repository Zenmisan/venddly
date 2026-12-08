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
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/help', label: 'Help center' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
];

/** Marketing site shell: floating pill nav, statement footer. The header links hide on phones, so the footer repeats them. */
export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 px-3 pt-3">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 rounded-full border border-line bg-surface/90 pl-5 pr-2 shadow-sm backdrop-blur">
          <Link to="/" aria-label="Venddly home" className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Site" className="hidden flex-1 justify-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) => cn('whitespace-nowrap rounded-full px-3 py-2 text-fg-secondary hover:bg-subtle hover:text-fg', isActive && 'bg-subtle text-fg')}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <Link to="/login" className="hidden whitespace-nowrap rounded-full px-3 py-2 font-medium text-fg-secondary hover:text-fg sm:block">
              Log in
            </Link>
            <Link to="/signup" className={cn(buttonClass({ size: 'sm' }), 'whitespace-nowrap rounded-full')}>
              Get started
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-8 pt-4">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
          <p className="max-w-3xl text-2xl font-semibold leading-tight tracking-tight lg:text-4xl">Your AI sales assistant, on the WhatsApp number your customers already have.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg-secondary">
            {FOOTER.map((l) => (
              <Link key={l.to} to={l.to} className="whitespace-nowrap hover:text-fg">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
