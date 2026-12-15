import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { blanksIn, parseInline, parseLegal } from './documents';

const dir = new URL('./content/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
const read = (f: string) => readFileSync(new URL(f, dir), 'utf8');

describe('legal content files', () => {
  test('all seven documents from the legal pack are present', () => {
    expect(files.sort()).toEqual(
      ['acceptable-use.md', 'buyer-privacy.md', 'credits.md', 'data-processing.md', 'payments.md', 'privacy.md', 'terms.md'],
    );
  });

  for (const f of files) {
    test(`${f}: no internal review notes, no em-dashes, starts with a title`, () => {
      const s = read(f);
      expect(s).not.toMatch(/LAWYER|BUSINESS:|VERIFY|NOT OFFERED AT LAUNCH/);
      expect(s).not.toContain('—');
      expect(parseLegal(s)[0]?.kind).toBe('title');
    });
  }

  test('the faster payout option is not published (not offered at launch)', () => {
    expect(read('payments.md')).not.toMatch(/Faster payout/i);
  });
});

describe('parser', () => {
  test('bold and blanks, with nested brackets kept whole', () => {
    expect(parseInline('Our cut is [X]% [plus ₦[Y]]. **Note.** ok')).toEqual([
      { text: 'Our cut is ' },
      { text: '[X]', blank: true },
      { text: '% ' },
      { text: '[plus ₦[Y]]', blank: true },
      { text: '. ' },
      { text: 'Note.', bold: true },
      { text: ' ok' },
    ]);
  });

  test('headings, ordered and unordered lists', () => {
    const blocks = parseLegal('# T\n\n## H\n\n- a\n- b\n\n1. x\n2. y\n\nPara one\ncontinues.');
    expect(blocks.map((b) => b.kind)).toEqual(['title', 'heading', 'list', 'list', 'para']);
    expect(blocks[3]).toMatchObject({ ordered: true });
  });

  test('blanks are listed for the draft banner', () => {
    expect(blanksIn('Contact [COMPANY NAME] at [SUPPORT EMAIL].')).toEqual(['[COMPANY NAME]', '[SUPPORT EMAIL]']);
  });
});
