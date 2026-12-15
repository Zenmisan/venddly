import acceptableUse from './content/acceptable-use.md?raw';
import buyerPrivacy from './content/buyer-privacy.md?raw';
import credits from './content/credits.md?raw';
import dataProcessing from './content/data-processing.md?raw';
import payments from './content/payments.md?raw';
import privacy from './content/privacy.md?raw';
import terms from './content/terms.md?raw';

/**
 * Venddly legal documents, from docs/reference/Venddly_Legal_Pack_Draft_Templates.pdf (2026-12-06).
 * Internal LAWYER / BUSINESS / VERIFY notes are left out; [BRACKETS] are blanks still to fill.
 * While LEGAL_STATUS is 'draft' every page shows a Draft banner. Switch only after lawyer review.
 */
export const LEGAL_STATUS: 'draft' | 'final' = 'draft';
export const LEGAL_VERSION = '1.0';
export const LEGAL_LAST_UPDATED: string | null = '15 December 2026';

export interface LegalDoc {
  slug: string;
  /** Short name for navigation. */
  nav: string;
  /** Who the document is for. */
  audience: 'Merchants' | 'Everyone' | 'Buyers';
  source: string;
}

export const LEGAL_DOCS = [
  { slug: 'terms', nav: 'Terms of Service', audience: 'Merchants', source: terms },
  { slug: 'payments', nav: 'Payments Terms', audience: 'Merchants', source: payments },
  { slug: 'credits', nav: 'Credits and Subscription', audience: 'Merchants', source: credits },
  { slug: 'acceptable-use', nav: 'Acceptable Use', audience: 'Merchants', source: acceptableUse },
  { slug: 'data-processing', nav: 'Data Processing', audience: 'Merchants', source: dataProcessing },
  { slug: 'privacy', nav: 'Privacy Policy', audience: 'Everyone', source: privacy },
  { slug: 'buyer-privacy', nav: 'Buyer privacy', audience: 'Buyers', source: buyerPrivacy },
] as const satisfies readonly LegalDoc[];

export type LegalSlug = (typeof LEGAL_DOCS)[number]['slug'];

export const legalPath = (slug: LegalSlug) =>
  slug === 'terms' ? '/terms' : slug === 'privacy' ? '/privacy' : `/legal/${slug}`;

export function findLegalDoc(slug: string | undefined) {
  return LEGAL_DOCS.find((d) => d.slug === slug) ?? null;
}

/* ---------- tiny markdown reader for the subset these files use ---------- */

export type Inline = { text: string; bold?: boolean; blank?: boolean };
export type Block =
  | { kind: 'title'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'para'; parts: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] };

/** Splits text into plain, **bold** and [BLANK] runs. Nested brackets stay inside one blank. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  let bold = false;
  let i = 0;
  const flush = () => {
    if (buf) out.push(bold ? { text: buf, bold: true } : { text: buf });
    buf = '';
  };
  while (i < text.length) {
    if (text.startsWith('**', i)) {
      flush();
      bold = !bold;
      i += 2;
    } else if (text[i] === '[') {
      let depth = 0;
      let j = i;
      for (; j < text.length; j++) {
        if (text[j] === '[') depth++;
        else if (text[j] === ']' && --depth === 0) break;
      }
      flush();
      out.push({ text: text.slice(i, j + 1), blank: true, ...(bold ? { bold: true } : {}) });
      i = j + 1;
    } else {
      buf += text[i++];
    }
  }
  flush();
  return out;
}

export function parseLegal(source: string): Block[] {
  const blocks: Block[] = [];
  const paras = source.trim().split(/\n\s*\n/);
  for (const p of paras) {
    const lines = p.split('\n');
    const first = lines[0]!;
    if (first.startsWith('# ')) blocks.push({ kind: 'title', text: first.slice(2).trim() });
    else if (first.startsWith('## ')) blocks.push({ kind: 'heading', text: first.slice(3).trim() });
    else if (/^(- |\d+\. )/.test(first)) {
      blocks.push({
        kind: 'list',
        ordered: /^\d+\. /.test(first),
        items: lines.map((l) => parseInline(l.replace(/^(- |\d+\. )/, ''))),
      });
    } else blocks.push({ kind: 'para', parts: parseInline(lines.join(' ')) });
  }
  return blocks;
}

/** Blanks still to fill in a document, for the Draft banner. */
export function blanksIn(source: string): string[] {
  return [...new Set(parseLegal(source).flatMap((b) =>
    b.kind === 'para' ? b.parts : b.kind === 'list' ? b.items.flat() : [],
  ).filter((p) => p.blank).map((p) => p.text))];
}
