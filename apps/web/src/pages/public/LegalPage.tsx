import { Fragment, useMemo } from 'react';
import { NavLink, useParams } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { cn } from '../../lib/cn';
import {
  type Inline,
  LEGAL_DOCS,
  LEGAL_LAST_UPDATED,
  LEGAL_STATUS,
  LEGAL_VERSION,
  type LegalSlug,
  blanksIn,
  findLegalDoc,
  legalPath,
  parseLegal,
} from '../../legal/documents';
import { NotFoundPage } from '../NotFoundPage';

function Runs({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.blank ? (
          <mark key={i} className={cn('rounded bg-warning-subtle px-1 text-warning', p.bold && 'font-semibold')}>
            {p.text}
          </mark>
        ) : p.bold ? (
          <strong key={i} className="font-semibold text-fg">
            {p.text}
          </strong>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * Legal documents from the legal pack. Phone: document tabs scroll across the top.
 * Desktop: document list on the left, the document on the right at reading width.
 */
export function LegalPage({ slug: fixedSlug }: { slug?: LegalSlug }) {
  const params = useParams();
  const doc = findLegalDoc(fixedSlug ?? params.doc);
  const blocks = useMemo(() => (doc ? parseLegal(doc.source) : []), [doc]);
  const blanks = useMemo(() => (doc ? blanksIn(doc.source) : []), [doc]);
  if (!doc) return <NotFoundPage />;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'type-label whitespace-nowrap rounded-md px-3 py-2 transition',
      isActive ? 'bg-accent-subtle text-accent' : 'text-fg-secondary hover:bg-subtle hover:text-fg',
    );

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="Legal documents" className="-mx-4 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0">
        <ul className="flex gap-1 lg:flex-col">
          {LEGAL_DOCS.map((d) => (
            <li key={d.slug}>
              <NavLink to={legalPath(d.slug)} className={linkClass}>
                {d.nav}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <article className="flex max-w-[720px] flex-col gap-4">
        {LEGAL_STATUS === 'draft' && (
          <Banner
            tone="warning"
            title="Draft for review. Not yet in force."
            body={
              blanks.length > 0
                ? `Highlighted blanks are still to be filled in (${blanks.length} in this document).`
                : 'This document is waiting for legal review.'
            }
          />
        )}
        {blocks.map((b, i) => {
          switch (b.kind) {
            case 'title':
              return (
                <header key={i} className="flex flex-col gap-1">
                  <p className="type-caption uppercase text-accent">For {doc.audience.toLowerCase()}</p>
                  <h1 className="type-display">{b.text}</h1>
                  <p className="type-body-sm text-fg-secondary">
                    Version {LEGAL_VERSION}. Last updated: {LEGAL_LAST_UPDATED ?? <mark className="rounded bg-warning-subtle px-1 text-warning">[DATE]</mark>}
                  </p>
                </header>
              );
            case 'heading':
              return (
                <h2 key={i} className="type-title mt-4">
                  {b.text}
                </h2>
              );
            case 'para':
              return (
                <p key={i} className="type-body text-fg-secondary">
                  <Runs parts={b.parts} />
                </p>
              );
            case 'list': {
              const Tag = b.ordered ? 'ol' : 'ul';
              return (
                <Tag key={i} className={cn('type-body flex flex-col gap-2 pl-6 text-fg-secondary', b.ordered ? 'list-decimal' : 'list-disc')}>
                  {b.items.map((item, j) => (
                    <li key={j}>
                      <Runs parts={item} />
                    </li>
                  ))}
                </Tag>
              );
            }
          }
        })}
      </article>
    </div>
  );
}
