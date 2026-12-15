# Lawyer's second review (2026-12-15): what is left

Headline: documents much improved, still not ready to publish. Keep Draft labels, no merchant sign-ups or payments on these terms yet.

## Done in the documents and app (2026-12-15)

- Contracting party: "Akin-David Ireyemi, trading as Venddly" until the company is incorporated (Terms opening and contact, Privacy 1).
- Terms 4: "does not take physical possession of or warehouse" products; proof review is an "administrative document check, not a regulatory approval", with reasonable care, authority checkers where available, records kept; right to remove or suspend on false or inconsistent documents or credible reports.
- Terms 13: indemnity does not cover our own conduct, negligence, misleading statements or legal duties.
- Payments 1, 4, 7, 9: Venddly only sends Paystack a request; Paystack decides independently on any delay or reserve.
- Credits 2: "not refunded" now says "except as set out in section 5".
- Retention reconciled (Privacy 7, DPA C8): customer chats and details deleted 30 days after the account ends; order and payment records kept up to 6 years only for tax, accounting and payment law; contacts 30 days after sync off; backups overwritten after [BACKUP RETENTION PERIOD].
- AUP 1 rebuilt in three parts: A banned by law (with sections cited), B allowed with proof, C not allowed on Venddly by our choice (vapes, alcohol, medicines, SIM cards, adult products).
- App wording: proof statuses say "Being checked" and "Accepted", never "Approved"; admin buttons "Accept document" and "Do not accept"; admin page reminds reviewers to use NAFDAC and NCC checkers.
- Backend asks: #43 (alcohol and medicines banned, phones need NCC proof, basis field, uniforms row, keep proof records).

## Founder actions

1. **Send the lawyer the two files they did not receive:** `docs/CATEGORY_RULES.md` and `dpo_appointment.md` (fill its blanks first: start date, hours, budget, training months). The DPO note should also cover: protection from interference or retaliation, direct access to senior management, and publishing the DPO contact and telling the NDPC.
2. **CAC incorporation:** instruct the firm. They need: proposed company name (and a backup), directors and shareholders with ID and beneficial ownership details, share split, registered office address, contact details.
3. **Paystack:** send the email below, then send the reply and the Paystack agreement to the lawyer.
4. **NDPC registration:** likely required (commercial ICT services on other people's devices). Ask the lawyer to handle or guide it; must be within 6 months of qualifying.
5. **DPIA for contact sync:** ask the lawyer to prepare it. We will supply the architecture and data-flow description (Claude can draft it from the code).
6. **Transfers:** for each provider, get the data processing agreement and confirm the entity and region. Cloudflare R2 location and Meta entity still blank in DPA E.
7. **Backups:** confirm how long Neon keeps history and backups (the Neon console, project settings, "history retention") and tell Claude the number for Privacy 7.
8. **AI training:** in each provider's console confirm API data is not used for training (Groq, Anthropic, Google AI Studio or Vertex paid project, OpenAI) and keep screenshots as evidence.
9. **AI disclosure evidence:** after the next deploy, message the store from a fresh number, screenshot the first reply, HUMAN, STOP and START, and keep them.
10. **Contact deletion evidence:** turn contact sync off on a test store and confirm the contacts are gone (Antigravity's sweep), including how backups treat them.
11. **Tax adviser:** VAT small-business exemption (turnover up to ₦100m, fixed assets up to ₦250m, not professional services) and the commission treatment.

## Email to Paystack (draft)

Subject: Confirmation of Venddly's role under our split-payment and subaccount integration

Hello Paystack team,

We run Venddly, software that helps merchants sell on WhatsApp. Merchants' customers pay through Paystack payment links. We create a Paystack subaccount for each merchant and use split payments so that the merchant's share settles directly to the merchant's bank account and our commission settles to us. Venddly never holds merchant funds.

Our lawyers have asked us to obtain Paystack's written confirmation of the following, so that we describe the arrangement accurately in our terms and assess our regulatory position:

1. Does Paystack independently onboard and verify each merchant subaccount (including the bank account checks), or does it rely on Venddly for this?
2. Does Paystack independently control payment processing, split settlement and payouts to merchants?
3. Is Venddly treated by Paystack solely as a software or technology provider in this arrangement?
4. Are our split instructions (subaccount percentage and settlement settings) simply technical configuration within Paystack's own payment infrastructure?
5. If Venddly asks Paystack to delay, reserve or restrict a merchant's settlement, does Paystack decide independently under its own rules whether to apply it?
6. Does this arrangement require Venddly to hold any additional authorisation or registration under Paystack's terms or regulatory framework?
7. Please also send us a copy of the agreement that governs our account and this integration, if it differs from your standard online terms.

Thank you,
Akin-David Ireyemi
Venddly
zenmisan@gmail.com

# Lawyer's final letter for this round (2026-12-15, partner-approved)

Status: CATEGORY_RULES reviewed (corrections applied below); DPO founder appointment **not approved**; Paystack agreement awaited; publication not cleared. Keep Draft labels, no merchant sign-ups or payments on these terms.

## Done

- CATEGORY_RULES: section 0 governance (version control, legal sign-off, system-level allowlist, no-go-live for Reported or To verify categories, with the list); tobacco, naira notes and uniforms confirmed by law with sections; uniforms limited to official uniforms, insignia and badges; SIM cards as platform policy; alcohol and medicines banned at launch; handmade cosmetics need NAFDAC facility recognition plus product registration; bleaching agents follow the 2019 Regulations (no 2% figure); cooked food split from packaged cakes; Food Hygiene Regulations 2025 noted as draft; NCC Class or Major licence; statuses AWAITING_REVIEW, VERIFIED_FOR_LISTING, REJECTED, EXPIRED.
- AUP: food hygiene wording no longer cites the draft regulations; NCC Class or Major licence; micro-scheme facility recognition; note that some part B categories are not open yet.
- Privacy 1: DPO is now [DPO NAME], independent, at [DPO EMAIL]. Privacy 9: NDPC within 72 hours, affected people at once if high risk.
- DPA E: sub-processors bound to report breaches without undue delay and not to pass data on.
- DPO note rewritten for an independent external DPO with the lawyer's nine points.
- Web app uses VERIFIED_FOR_LISTING and the new NCC proof labels.
- Backend asks: #44 updated (Class/Major licences, NAFDAC_FACILITY, AWAITING_REVIEW), #45 (no-go-live, allowlist, policy version).

## Founder actions (new or changed)

1. **Engage an independent external DPO** under a service contract (the lawyer can likely recommend one). Then fill [DPO NAME] and [DPO EMAIL] in the Privacy Policy and the blanks in `dpo_appointment.md`, and sign it by board resolution after incorporation.
2. **Ask the lawyer to clear the pending categories** (CATEGORY_RULES section 0). Until each is cleared it stays closed in the app. Raw foodstuff, electronics, toys and livestock are big for WhatsApp sellers, so ask for those first.
3. **Confirm the bleaching-agent list** in the NAFDAC 2019 Regulations (the lawyer or NAFDAC).
4. Still open from before: CAC incorporation instructions, Paystack email and agreement, NDPC registration, contact-sync DPIA, transfer agreements per provider, backup retention figure, AI-training screenshots, WhatsApp test screenshots, contact deletion test, tax advice.
