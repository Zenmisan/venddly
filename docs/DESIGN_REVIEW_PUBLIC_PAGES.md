# Design review: public pages (2026-12-08)

Pages: Landing, Features, How it works, Pricing, Contact (`apps/web/src/pages/public`, `layouts/PublicLayout.tsx`).
Reviewed with Hallmark (`audit`) and UI/UX Pro Max. These pages have no Figma frames yet.

## Fixed during the review
- **Dark mode contrast (critical).** White text sat on the dark-mode accent `#62DBAD`. Affected: the CTA band, the chat demo header, the onboarding buyer preview and the bell badge (on `#FFA6A1`). All now use `text-fg-inverse`.

## Hallmark findings (not yet fixed)

**Critical**
1. **Template structure.** Landing: hero, then 4 equal icon cards, then a split trust section, then a CTA band, then the footer. Features: 3 rows of 4 identical icon cards (`MarketingPages.tsx:102, 184`). Every AI landing page has this shape. Fix: stop using cards and let a real WhatsApp conversation carry the page.
2. **Generic "AI nav" and footer** (`PublicLayout.tsx:25-62`). Fix: give them a shape that fits the brand. Needs a nav/footer decision.

**Major**
3. **An uppercase eyebrow over every heading.** There are 6 (`MarketingPages.tsx:81, 112, 178, 211`, `PricingPage.tsx:57`, `ContactPage.tsx:33`). Fix: remove them, except the How it works step numbers.
4. **Icon-tile cards** (`Feature` in `MarketingPages.tsx:32`, `Row` in `ContactPage.tsx:12`): icon circle, heading and two lines, repeated. Fix: put the icon inline with the heading, vary the sizes, or drop the icons.
5. **Two similar sans-serif fonts** (DM Sans for headings, Inter for body) with no display contrast. This comes from the Figma brand, so changing it is a brand decision.
6. **Pricing is 4 equal columns** (`PricingPage.tsx:73`). That is fine for pricing, but nothing guides the choice. Fix: add a one-line "which plan is for me", based on chats per month.

**Minor**
7. Every section has the same padding (`Section`, `py-10 lg:py-16`).
8. The hero headline uses raw `text-4xl` instead of a type token (`MarketingPages.tsx:82`).
9. Prices and credit counts have no `tabular-nums` (`PricingPage.tsx`).
10. The surface is pure `#FFFFFF` (`styles.css:33`). This is a Figma brand token, so leave it unless the brand changes.

Summary: 2 critical · 4 major · 4 minor. Verdict: it reads as AI-generated. The copy is honest and avoids invented numbers, but the layout is a template.

## Follow-up (2026-12-08)
- Landing rebuilt as a Feature Stack: the demo video is the hero, a sticky phone plays the sale step by step, and there are no icon cards. Header is now a floating pill and the footer is one closing statement. This fixes findings 1 to 4 on the landing page.
- Features, How it works and Contact still use icon cards (findings 3 and 4).
- Demo video: `apps/web/public/demo/venddly-demo.mp4`, recorded from `/demo` with `bun scripts/record-demo.ts`.

## UI/UX Pro Max notes
- Touch targets, focus ring, labels and the absence of emojis all pass.
- It recommends social proof before the CTA. **We have none.** Do not invent any. Add 2 or 3 real merchant quotes (with permission) after beta.
- It recommends a short demo video. A real screen recording of a WhatsApp chat with the AI, ending in a Paystack payment, would be the best asset.
- Its suggested palette (blue and orange) was ignored, because the brand is locked by Figma.
