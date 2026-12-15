# Legal pages: remaining blanks (updated 2026-12-15)

Files: `apps/web/src/legal/content/*.md`. Pages stay marked Draft (`LEGAL_STATUS`) until a lawyer signs off.

## Filled
- From code and brief: plan names; 90-day credit expiry; risk stage caps and thresholds; 14 days' notice before debt collection; 6-year billing records.
- Sub-processors: Google Cloud app server (United Kingdom, europe-west2, founder confirmed), Firebase Hosting (Google, United States), Neon (United Kingdom, eu-west-2 from DATABASE_URL), Groq, Anthropic, Google Gemini and OpenAI (United States), Cloudflare R2, Paystack (Nigeria), WhatsApp / Meta, Google Gmail. No SMS or error-logging provider is used.
- Founder decisions (2026-12-15):
  - Pay-as-you-go minimum balance 1 credit. The Plan page and Help FAQ now match: under 200 is only a warning.
  - Cancellation fee cap 20% (or real cost, if lower).
  - Disputes go to the courts of Lagos State, after talking first.
  - Both "not refunded" sentences kept.
  - AI training promise kept. The Gemini key is on a billed project (founder confirmed).
- Pack defaults accepted:
  - Notice: 30 days for prices and fees, 14 days for Terms.
  - Payments: 3-day card retry, 14-day refund window, 30-day read-only period.
  - Replies: 5 working days for complaints, 30 days for data requests.
  - Refunds: 7 days to cover one, 7 days with no reply before a direct refund.
  - Retention: 12 months each for proof of delivery, chats and orders, and security logs.
  - Deletion 30 days after closure.
  - Liability cap: fees from the last 3 months.
- Privacy cookie line made true: sign-in cookies only, no analytics.

## Company details (founder, 2026-12-15)
- Venddly Technologies, 2B Community Road, Akoka, Lagos. Email zenmisan@gmail.com for support, data protection and abuse until there is a domain. Phone +234 701 628 2012.
- No RC number yet, so the Terms say "a business based in Nigeria", not "a company registered in Nigeria". Update once CAC registration is done (lawyer question 1).
- Payments Terms section 7 now opens "Until you reach Stage 2, or if our risk checks flag your account" (founder approved).
- Lawyer message: `lawyer_questions.md`.

## Left as is on purpose
- `[STORE CONTACT]` in the buyer privacy notice is the store's own contact, filled per store.

## Lawyer
- Extra prohibited items in the Acceptable Use Policy.
- Cookie banner wording: with only sign-in cookies, a banner may not be needed.
- Final review, then set `LEGAL_STATUS` to `'final'`.

## Code mismatches (api_requests #34)
- Copy says the cut is 5%, but `platformCutBps` defaults to 350 (3.5%).
- Stage 1 "payouts are weekly" is not applied: subaccounts are created without `settlement_schedule`.
