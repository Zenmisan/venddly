# Plan: VendorMind replica (rebranded Venddly)

Icons (founder 2026-12-08): Material Symbols (Material 3, rounded) for navigation and feature icons; Lucide for small inline actions.

Phase 1 "interpretation" (2026-12-08) was rejected by the founder and is superseded; its token values are replaced by VendorMind's exact values in Phase A.

- [x] A. Foundation (2026-12-08): `src/vendormind.css` = VendorMind index.css verbatim; `#root.app-shell` + `html.dark` default; light variant of VendorMind vars; --vd-* mapped to VendorMind values (tokens.test.ts); Button/Card/Badge/Input/Select/Banner/Skeleton/EmptyState/StatCard/FilterPills now render VendorMind classes (btn-primary, card, badge, input, stat-card, filter-pill, empty-state, skeleton). Deps: framer-motion, lenis, @iconify/react + material-symbols. Verified tsc, 165 tests, build.
  Was: VendorMind `index.css` copied into `apps/web/src/vendormind.css` (rebranded), Venddly tokens mapped onto VendorMind variables so every not-yet-ported screen already uses VendorMind's palette; light variant; add framer-motion, lenis. Verify: tsc, tests, build, screenshots.
- [~] B. Public site (2026-12-08): `/` = `pages/public/VmLandingPage.tsx` (VendorMind Landing.tsx copied; own nav/footer) + `components/vm/Hero3DPhone.tsx` + `lib/useScrollReveal.ts`. Rebranded; sign-in -> /login, /signup; live plans in VendorMind pricing cards; real demo video in the demo section; unbacked claims swapped for true facts (24/7, Free plan, 1 credit per AI conversation, Paystack to your bank). Side-by-side screenshot matches VendorMind. Still to do: features / how-it-works / pricing / contact / privacy / terms / about / help pages in VendorMind's LegalPage shell; DemoAgent (needs a demo-chat endpoint); re-record the demo video after screens are ported.
  Was: VendorMind Landing (+ Hero3DPhone, useScrollReveal, Lenis) and its marketing/legal page shell, rebranded, with Venddly facts and live pricing. DemoAgent widget once a demo-chat endpoint exists (backend request).
- [ ] C. App shell: VendorMind Sidebar + page header pattern on desktop; VendorMind-styled bottom tabs on phones.
- [ ] D. Core screens from VendorMind files: Dashboard->Home, Conversations->Inbox, Orders, Products->Catalog, Insights, Wallet->Plan/Payouts, Settings, Onboard->Onboarding, WhatsAppConnectModal->Link WhatsApp.
- [ ] E. Venddly-only screens in VendorMind style: auth, refunds, disputes, customers, AI settings sub-pages, notifications, money sub-pages, states (offline, maintenance, 404), public order tracking, invite.
- [ ] F. Verification: side-by-side with VendorMind, all routes x 390/1440 x dark/light, tsc/tests/build, UI_STATUS.
