# Plan: Phase 2B Milestone 1 - Web App Foundations

- **Owner**: `Claude`
- **Branch**: `main`
- **Locked Paths**: `apps/web/**`, `.agents/tracks/phase2b_web_foundation_20261206/**`

## Tasks
- [x] Register track in `.agents/tracks.md` with Owner, Branch, Locked Paths.
- [x] Scaffold `apps/web` (package.json, tsconfig, vite config, index.html, entry) and install dependencies.
- [x] Theme: CSS variables (dark default + light) from `@venddly/shared` tokens, Tailwind v4 `@theme` mapping, theme toggle. Test keeps CSS in sync with shared tokens.
- [x] API layer (tests first): `apiClient`, `ApiError`, mock adapter, endpoints + query keys.
- [x] Navigation config (role-filtered) + status strip state logic (tests first).
- [x] App shell: sidebar, bottom tabs + More page, status strip, global banner, top bar.
- [x] Routes: public, account, onboarding (steps 2 to 11 frame), merchant areas, buyer tracking; placeholder pages. Home and Track order use real (mock) data.
- [x] Base UI components: Button, IconButton, Badge/StatusBadge, Card, Banner, Skeleton, EmptyState, placeholder Logo.
- [x] Verify: typecheck (0 errors), tests (28 pass), vite build (succeeds).
- [x] Verify in browser at 390 px and 1440 px (headless Chromium at 390x844 and 1440x900, plus the live browser in dark mode).
- [x] Reconcile with the live contract (static, 2026-12-07): provisional types deleted, web uses shared DTOs; `aiOffReason` drives the AI chip and banner (tests first); onboarding slugs, tones and sell options come from shared; theme colors come from shared `VENDDLY_COLORS`. 53 tests pass, typecheck clean.
- [x] Read the API handlers against their types: `status-strip`, `/me` match; `/home` and public order do not (api_requests #13, #14).
- [ ] Live run against `apps/api`: needs a local `.env`, Postgres + Redis (`infra/docker/docker-compose.local.yml`) and a Neon Auth session, so it waits on the auth wiring (Milestone 2) and on #13, #14.

## Milestone 1b: Figma sync and onboarding (2026-12-07)
Decisions (founder, 2026-12-07): use the Figma variables (not the brief palette); theme follows the device setting, dark if unknown; onboarding uses the Figma prototype order (9 steps after removing Verify phone, no Choose plan step, payout skippable).
- [x] Tokens from Figma: `src/theme/designTokens.ts` + `styles.css` (light and dark), radius md 10 / lg 16, DM Sans headings, `type-*` text styles. Test now checks CSS against the Figma tokens (shared tokens update is api_requests #10).
- [x] Theme: saved choice, else device setting, else dark (index.html + useTheme, live media-query follow).
- [x] Components to Figma spec: Button (+ `buttonClass` for links), Input, Select, Badge, Card, Banner, StatCard, ChatBubble, Status strip (Connected / Disconnected / Paused, tests first), phone tab bar with Figma icons, real logo mark.
- [x] Home rebuilt from Figma 27:2252 (mock data matches the design).
- [x] Onboarding: Welcome + 9 steps (Verify phone removed 2026-12-07: linking WhatsApp proves the number; phone kept on Create account for information and prefilled on Link WhatsApp), shared StepFrame, draft kept in sessionStorage (no password), validation tests first, pairing-code expiry, Go live gated on WhatsApp link.
- [x] Verify: typecheck 0 errors, 49 tests pass, build succeeds, browser check (validation, step flow, Go live gating, no console errors).
- [x] Neon Auth wired (2026-12-07): `@neon/neon-js` client through the API's `/api/auth` relay (first-party cookie); Create account signs up, Store profile creates the store (`POST /stores`) and saves progress (`PATCH /onboarding`); `/login` page; signed-out users go to `/login`, signed-in users without a store go to Store profile. Auth errors mapped to plain words (tests first). Mock mode never calls Neon Auth. 56 tests pass, typecheck clean, build OK.
- [ ] Live sign-up check by the founder (the agent does not create accounts on the hosted Neon Auth), then check Home, status strip and onboarding against live data.
- [ ] Wire the remaining onboarding steps (WhatsApp pair, products, payout, go live) to their endpoints.

## Milestone 1c: Desktop layouts for phone-first screens (founder request, 2026-12-07)
Figma only has phone frames for these; the desktop layout is ours, built from the same tokens and components. Phone views stay exactly as designed.
- [x] `SplitShell` (lg, 1024 px+): brand side panel on the left, content on the right.
- [x] Onboarding steps: side panel lists all 9 steps (done / current / to do), form as a card, buttons inline.
- [x] Welcome: benefits in the side panel, larger headline, sample AI chat, buttons inline.
- [x] Log in: pitch and benefits in the side panel, form as a card.
- [x] Merchant area already had a desktop sidebar and a 2-column Home; checked at 1440 px.
- [x] Verify: typecheck clean, 56 tests pass, build OK, headless screenshots at 1440x900 and 390x844 (phone unchanged).
- Rule from now on: every new screen (Inbox, Orders, Catalog, ...) ships with both phone and desktop layouts.

## Milestone 1d: Legal pages and in-app consent (source: docs/reference/Venddly_Legal_Pack_Draft_Templates.pdf, 2026-12-06)
- [x] Legal documents as content files (Parts 1 to 5, 6H, 7), LAWYER / BUSINESS / VERIFY notes left out, [PLACEHOLDERS] highlighted, Draft banner until filled. Tests: no internal notes, no em-dashes, every document has a version.
- [x] Legal page with document nav (phone + desktop); routes /terms, /privacy, /legal/:doc.
- [x] Part 8 consent wording verbatim in one module (test against the pack), Checkbox component.
- [x] Onboarding tick boxes: Create account (required + optional email tips), Protect chats (required before sync), Payout (required), Go live (required); each recorded via POST /consents.
- [x] Verify: typecheck clean, 77 tests pass, screenshots 390 + 1440 (legal page, Create account).
- Backend asks logged as api_requests #16 (marketing opt-in field, storeId validation, re-acceptance).

## Milestone 1e: Live mode, WhatsApp linking, Inbox (2026-12-07)
- [x] Web dev server runs in live mode (`apps/web/.env.local`: `VITE_API_MODE=live`, ignored by git). `VITE_NEON_AUTH_URL` can override the auth URL; by default the web uses the API relay. Vite proxy forwards WebSockets.
- [x] Link WhatsApp: `POST /whatsapp/pair` (code or QR), checks `/whatsapp/status` every 2 s, renders the real QR code (`qrcode`), and moves on when CONNECTED. The view logic was written test-first (6 tests).
- [x] Inbox: list with filters and search, chat thread (needs you / takeover / resumed / sending), customer panel, chat options, empty / loading / disconnected states, sample data that changes in memory, and a WebSocket hook. Phone shows the chat full screen; desktop has three columns.
- [x] Verify: typecheck clean, 97 tests pass, build OK, screenshots at 390 and 1280.
- [ ] Live check of pairing with a real phone (founder).
- [x] Moved Inbox to the new shared types (`ConversationDetailResponse`, `latestOrder`, `handoffReason`; `/me` has `pendingConsents`).

## Milestone 1f: Orders (2026-12-08)
- [x] Order rules test-first (badges, filters, next delivery step, delivery chips, after-payout rule): 8 tests.
- [x] List (phone list, desktop table and panel), detail for every status, refund (and after payout), dispute, over limit, empty / loading / error. Sample data changes in memory.
- [x] Verify: typecheck clean, 105+ tests pass, build OK, screenshots 390 + 1280.
- Backend asks: api_requests #18.

## Milestone 1g: Catalog (2026-12-08)
- [x] Catalog rules test-first (stock badges, naira to kobo, product validation, cancellation options from the Legal Pack): 9 tests.
- [x] List (phone list, desktop table), empty, add / edit (photos via R2 upload URL, price required), detail, cancellation policy. Sample data changes in memory.
- [x] Verify: typecheck clean, tests pass, build OK, screenshots 390 + 1280.
- Backend asks: api_requests #19.

## Milestone 1h: WhatsApp settings and protected chats (2026-12-08)
- [x] Protected chats badge rule test-first. Fixed: Inbox "Add to ignore list" sent `name`; the schema field is `displayName`.
- [x] WhatsApp connection (phone) / WhatsApp and protected chats (desktop), protected chats with search, remove, add from synced contacts or by number, disconnect (`/whatsapp/reset`), relink with live pairing code or QR (expired, connected).
- [x] Verify: typecheck clean, tests pass, build OK, screenshots 390 + 1280.

## Milestone 1i: Money, plans and payouts (2026-12-08)
- [x] `moneyModel` test-first (11 tests): PAYG shows an exact credit count, never a percentage; billing alerts (over limit, out of credits, low, expiring in 7 days); store level progress; masked account.
- [x] Shared `MoneyOverviewResponse`, typed settlements, ledger and invoices, direct FREE/PAYG switch (Antigravity). Sample data has `?mockBilling=payg|over|out|low|expiring|owed`.
- [x] Loop A under `/app/plan`: Plan and credits (and its states), Choose a plan (Part 8 auto-renew tick box), Top up (Part 8 expiry tick box), Renewal, Cancel, Invoices, Credit history.
- [x] Loop B under `/app/money`: Payouts, All payouts, Store level, Money owed, Bank transfer; Settings > Payout bank account. Onboarding payout step now uses the same live form (`/banks`, resolve, `/payout-setup`).
- [x] Verify: typecheck clean, 127 tests pass, build OK, screenshots 390 + 1280 for every screen and state. Gaps logged as api_requests #20.
- [x] Founder rule: a paid plan must be cancelled before switching to Free or pay as you go. Choose a plan locks both and links to Cancel plan.
- [x] Wired the #20 follow-ups: days active on Store level, Pay now on Money owed, card on file on Renewal.

## Milestone 1j: AI settings and Settings (2026-12-08)
- [x] `settingsModel` test-first (9 tests): working-hours summary ("Mon to Sat, 8am to 8pm"), time format, hours parsing, delivery zone checks, example reply per tone.
- [x] AI: hub (phone) / profile and rules (desktop), Personality, Rules (when to ask you, working hours, rules the AI learned), Working hours editor, Away message, Review replies. Turning the AI back on uses the Part 8 go-live tick box.
- [x] Settings: hub, Delivery zones, Notifications (WhatsApp disconnected always on), Team access, Invite, Privacy and legal, Consent log, Delete account review.
- [x] Verify: typecheck clean, 136 tests pass, build OK, screenshots 390 + 1280. Missing routes logged as api_requests #21.

## Milestone 1k: #21 follow-ups, chat mode, app states, onboarding preview (2026-12-08)
- [x] Wired #21: consent log, AI reviews (server saves the rule), data export, deletion request, zone PATCH, team role and remove, order-approval guardrail.
- [x] Chat mode screen (Smart Auto, Strict Business, Dedicated Line; pause timer; greeting).
- [x] `appStatus` test-first (4 tests): 401 -> "You were signed out" (Sign in returns to the same screen), 503 -> maintenance. Offline banner, generic error page, Home loading and Home error. Sample data: `?mockState=signed-out|maintenance|home-error|home-loading`.
- [x] Onboarding live buyer preview (third column at 1280 px and up).
- [x] Verify: typecheck clean, 140 tests pass, build OK, screenshots 390 + 1280.

## Milestone 1l: last P0 screens without a design (2026-12-08)
- [x] `notificationModel` test-first (3 tests): where each alert opens, Today / Yesterday / Earlier.
- [x] Notification center and header bell (unread count, refreshes every minute and on `notification.new`).
- [x] Forgot password, Reset password, Verify email (Neon Auth calls).
- [x] Account: name, phone, marketing emails (PATCH /me), password reset link, sign out (first sign-out button in the app); linked from Settings, More and the sidebar store card.
- [x] Money overview cards on Payouts. Landing, Features, How it works (no invented numbers or prices).
- [x] Verify: typecheck clean, 143 tests pass, build OK, screenshots 390 + 1280.

## Milestone 1m: pre-beta public pages and invite (2026-12-08)
- [x] Pricing from public `GET /billing/plans` (`planLines` test); checked against the live backend (Starter ₦8,500, Pro ₦30,000).
- [x] Contact page (support and sales email; no invented reply times).
- [x] Accept team invite `/invite/:inviteId` (`inviteProblem` test); `safeNext` (test) lets log in and sign up return to the invite; signing in clears a stale signed-out state.
- [x] Verify: typecheck clean, 147 tests pass, build OK, screenshots 390 + 1280.
- [ ] Backend: accept route (api_requests #23).
- [ ] Next: pause new screens; Phase 3 live E2E with the founder.

## Milestone 1n: product demo video (2026-12-08)
- [x] `demoTimeline` test-first: what is on screen at any time t (pure function).
- [x] `/demo` page: buyer WhatsApp phone + merchant app panel driven by one clock; live autoplay or frame-stepped for recording.
- [x] `scripts/record-demo.ts`: Chromium over CDP steps frames, ffmpeg builds MP4 (1920x1080, 30 fps).
- [x] Honest: labelled demo store, sample data, no Paystack logo, no invented fees or results.
- [x] Verify: tests, typecheck, build, watch the MP4.

## Milestone 1o: landing page redesign (2026-12-08)
- [x] Feature Stack landing: demo video hero, sticky demo phone synced to 5 sale steps (phone inline on mobile), personal-chat section, pricing teaser.
- [x] Floating pill nav, statement footer (all public pages).
- [x] Verify: typecheck, 154 tests, build, screenshots 390 + 1440.

## Notes
- Bundle is 541 kB (172 kB gzip); add route-level code splitting when real screens land.
- Logo mark exported from Figma (`src/assets/logo-mark.webp`, 168x110, 4 kB).
- Figma tab icons ship with baked colors; drawn inline with currentColor so they follow the theme (feedback sent to Figma).
- Not on the Figma Home but kept from the brief: Zinc briefing and Recent chats cards.
- Store profile is Required (founder, 2026-12-07), replacing the Skip shown in Figma.

## Verification Commands
```bash
cd /home/zenmi/Projects/vendly
bun --cwd apps/web run typecheck
bun --cwd apps/web test
bun --cwd apps/web run build
```

## 2026-12-16: Store name editing and category picker
- [x] Settings > Business Profile: owners can rename the store (PATCH /stores/:id/profile `{ name }`, 2 to 120 characters). Others see it read-only. Saving refreshes /me, so the sidebar and AI greeting use the new name.
- [x] Product form: native category select replaced by `features/catalog/CategoryPicker.tsx`. It has a search box, sticky group headings, a "Not open yet" tag on closed categories, a check on the chosen one, and the group name under the choice. Keyboard: arrows, Enter, Escape. It uses the ARIA combobox and listbox pattern.
- [x] `filterPickerGroups` in categoryModel with 4 tests.
- Verify: `bunx tsc --noEmit -p apps/web`, `bun test` (apps/web), `bun run build`; checked manually on the mock dev server (search, keyboard pick, rename and save).
