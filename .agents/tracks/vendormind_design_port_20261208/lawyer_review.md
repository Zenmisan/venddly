# Lawyer review of the legal pack (received 2026-12-15)

Preliminary review, not a final opinion. Headline: **not ready to publish; keep the Draft labels; do not accept merchant sign-ups or process payments on the current drafts.**

## Applied to the documents (2026-12-15)

| Lawyer item | Where |
| --- | --- |
| Q12 / A1.3 liability: 12 months, minimum floor, carve-outs, consumer and data rights kept | terms.md §12 (floor is the blank `[MINIMUM LIABILITY AMOUNT]`) |
| A1.3 indemnity only to the extent caused by the merchant | terms.md §13 |
| Q13 / A1.4 30-day good-faith talks, Lagos courts, interim relief | terms.md §14 (lawyer's wording) |
| A1.2 AI section does not cut our own legal duties | terms.md §5 |
| A1.5 contact sync described precisely | terms.md §3, privacy.md §2, data-processing.md §G |
| Q3 / A2.2 to A2.6 three kinds of recovery, itemised notice, 14-day dispute, no commission increase, card only with express consent | payments.md §6, §8 |
| A2.1 / A2.3 Paystack controls funds and settlement | payments.md §1, §4, §9, §9a ("may be weekly") |
| Q4 / A2.7 FCCPA s120 cancellation fees | payments.md §14 |
| Q5 / A3.2, A3.6 refunds on discontinuation or termination without cause, statutory rights kept, closed-account rules | credits.md §5, §7 |
| A3.3 affirmative auto-renew (matches the tick box on the Plan screen) | credits.md §2 |
| A3.4 no overage charge without agreement | credits.md §2 (api_requests #38) |
| A3.5 / Q6 prices, dates and VAT shown before paying | credits.md §3, §4 |
| Q14 to Q19 / A4 banned categories, licence checks | acceptable-use.md §1, §6 |
| Q10 first-reply AI disclosure | acceptable-use.md §3, buyer-privacy.md (api_requests #35, #36) |
| A6.1 lawful basis per purpose | privacy.md §3 |
| Q8 / A6.3 NDPA s41 to 43 transfers, countries named | privacy.md §6, data-processing.md §F |
| Q11 / A6.6 essential-cookie notice | privacy.md §11 |
| A6.7 / A7 rights routes, roles, STOP does not delete, NDPC | privacy.md §8, buyer-privacy.md |
| A5 processing particulars, processor duties, sub-processor changes | data-processing.md §A to §E |

## Founder decisions (2026-12-15)

- Liability floor ₦500,000 (terms.md §12).
- Credits expire after 12 months (credits.md). App copy updated to 12 months after backend #39 shipped (018d9dd).
- Live animals allowed with proof of lawful sourcing, permits and humane handling (acceptable-use.md). Founder wants a wider category-rules project (see plan).
- Founder is DPO for now. Independence note drafted in `dpo_appointment.md`, to sign.
- Sign-up screen now points to Terms §12 above the tick box.
- Alcohol, tobacco and vapes: still allowed to adults with age rules, awaiting confirmation.

## Original list of open decisions

1. **Minimum liability floor** (terms.md §12). Pick a Naira amount, for example ₦500,000.
2. **Credit expiry.** Lawyer recommends at least 12 months instead of 90 days. Changing it needs `CREDIT_DEFAULTS.defaultExpiryDays` (shared, backend) and the top-up consent note, so docs still say 90 until decided.
3. **Live animals.** Now banned outright (lawyer's simpler option). Say if you want to allow them with checks.
4. **Alcohol, tobacco, vapes.** Allowed to adults with age rules. Lawyer says you may ban them outright instead.
5. **DPO.** Founder as DPO needs a written independence note and safeguards, or appoint an external DPO. Use a dedicated business email once there is a domain.
6. **Show the liability clause before sign-up** (FCCPA s128). Suggest a one-line notice above the sign-up tick box linking to Terms §12. Web change, waiting for a yes.

## Non-document work before launch (not code)

- CAC: incorporate a private company limited by shares, then put the exact name, RC number and registered address in terms.md and the footer.
- CBN: send the Paystack agreement and subaccount/split set-up to the lawyer; get Paystack's written confirmation that it handles the regulated acquiring, processing and settlement.
- NDPC: confirm registration as a data controller/processor of major importance.
- DPIA for contact sync before that feature goes live; verify personal-chat content is never accessed or stored.
- Transfers: record the NDPA basis for each overseas provider; confirm R2 location and the Meta entity (blanks in data-processing.md §E).
- AI providers: confirm in each contract or console that API data is not used for training (Groq, Anthropic, Gemini paid tier, OpenAI). privacy.md §4 now makes that promise.
- VAT: get tax advice on the small-business exemption and on how the 5% cut counts toward turnover.
- Version: when finalising, bump LEGAL_VERSION and `CURRENT_LEGAL_VERSIONS` (shared) together so existing users re-accept.

## Backend asks filed

#35 first-reply AI disclosure, #36 STOP / HUMAN keywords, #37 delete contacts when sync is off, #38 confirm no overage billing. Still open from before: #34 (3.5% vs 5% cut, weekly settlement not set).
