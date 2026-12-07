import type { ReactNode } from 'react';
import { Logo } from '../brand/Logo';

/**
 * Desktop frame for the screens designed phone-first (Welcome, onboarding steps, log in).
 * Phone: only `children`, full width, exactly as in Figma.
 * Desktop (lg, 1024 px and up): a brand panel on the left (logo + `aside`) and the content
 * column on the right, centred at up to 560 px.
 */
export function SplitShell({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[minmax(360px,440px)_minmax(0,1fr)]">
      <aside className="hidden border-r border-line bg-surface lg:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-8 overflow-y-auto px-10 py-12">
          <Logo />
          {aside}
        </div>
      </aside>
      <div className="flex min-h-dvh flex-col lg:items-center lg:justify-center lg:px-12 lg:py-12">{children}</div>
    </div>
  );
}
