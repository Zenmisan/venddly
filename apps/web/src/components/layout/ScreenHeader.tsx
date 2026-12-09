import type { ReactNode } from 'react';
import { DetailHeader } from '../vm/DetailHeader';

/** Sub-screen header: VendorMind page header with a back link (same as DetailHeader), on phone and desktop. */
export function ScreenHeader({ back, backLabel, title, subtitle, eyebrow, action }: { back: string; backLabel: string; title: ReactNode; subtitle?: ReactNode; eyebrow?: string; action?: ReactNode }) {
  return (
    <DetailHeader
      back={back}
      backLabel={backLabel}
      title={
        <>
          {eyebrow && <span style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#818CF8', marginBottom: '0.3rem', fontFamily: 'var(--font-body)' }}>{eyebrow}</span>}
          {title}
        </>
      }
      sub={subtitle}
      action={action}
    />
  );
}

/** Page actions: a row under the content (full-width buttons on small phones). */
export function ScreenFooter({ children }: { children: ReactNode }) {
  return <footer className="vd-actions vd-screen-footer">{children}</footer>;
}
