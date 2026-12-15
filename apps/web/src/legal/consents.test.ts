import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { CONSENT_DOCUMENT_TYPES, recordConsentSchema } from '@venddly/shared';
import { CONSENTS, consentRecords } from './consents';

// Part 8 text from the pack (pdftotext -layout), checked into the track folder.
const pack = readFileSync(
  new URL('../../../../.agents/tracks/phase2b_web_foundation_20261206/legal_pack_part8.txt', import.meta.url),
  'utf8',
).replace(/\s+/g, ' ');

// Blanks in the pack that the founder has filled in: [in the app, as in the pack].
const FILLED_BLANKS: Array<[string, string]> = [
  ['Our cut is 5%', 'Our cut is [X]%'], // founder, 2026-12-09
  ['Credits expire 12 months after purchase', 'Credits expire [90] days after purchase'], // founder, 2026-12-15
];
const asInPack = (text: string) => FILLED_BLANKS.reduce((t, [filled, blank]) => t.replace(filled, blank), text);

describe('Part 8 consent wording', () => {
  for (const [key, c] of Object.entries(CONSENTS)) {
    test(`${key}: wording appears word for word in the legal pack`, () => {
      expect(pack).toContain(c.wording);
      if ('note' in c) expect(pack).toContain(asInPack(c.note));
    });
  }

  test('every required consent maps to a known document type and passes the API schema', () => {
    for (const key of Object.keys(CONSENTS) as (keyof typeof CONSENTS)[]) {
      for (const r of consentRecords(key)) {
        expect(CONSENT_DOCUMENT_TYPES).toContain(r.documentType);
        expect(recordConsentSchema.safeParse(r).success).toBe(true);
      }
    }
  });

  test('sign-up records the four documents it names', () => {
    expect(consentRecords('signUp').map((r) => r.documentType)).toEqual([
      'TERMS_OF_SERVICE',
      'PAYMENTS_TERMS',
      'ACCEPTABLE_USE_POLICY',
      'PRIVACY_POLICY',
    ]);
  });
});
