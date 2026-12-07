# Venddly - Multi-Agent Execution Plan & File Ownership Matrix

> **Purpose**: Defines the exact build sequence, hard file-ownership boundaries, and contract handoffs between **Antigravity** and **Claude** inside `/home/zenmi/Projects/vendly` so both agents can work in parallel with **zero file collisions** and **zero conflicting architectures**.

---

## 1. Decision: Direct Monorepo Build (Not Figma Make)

We are **NOT** using Figma Make. Figma Make outputs throwaway prototype code that cannot wire cleanly into Neon Auth, Fastify `/api/v1/*`, WebSocket live chat, Paystack Native Splits, or shared TypeScript contracts.

Instead, we build the real production **Venddly** monorepo directly in `/home/zenmi/Projects/vendly`, using the Figma file (`Venddly Design`) as the visual source of truth for `apps/web/` and `apps/mobile/`.

---

## 2. Strict File Ownership Matrix (Zero Collisions)

Rule: **An agent NEVER edits files outside its owned folders** unless the founder explicitly reassigns a task.

| Directory / Scope | Owner | Other Agent Access | Responsibility |
|---|---|---|---|
| `packages/shared/` | **Antigravity** | Read-only (Claude imports types, Zod schemas, tokens) | Shared TypeScript DTOs, Zod validators, Figma design tokens, plan/credit/stage constants, copy keys, pure business calculators. |
| `packages/db/` | **Antigravity** | Read-only | 29-model Prisma 7 PostgreSQL (`pgvector`, `@default(uuid(7))`) schema in `public` (`User` mirrors `neon_auth.user.id`), migrations, tenant-scoped DB client, append-only `ConsentLog` & `CreditLedgerEntry`. |
| `packages/payments/` | **Antigravity** | Read-only | Paystack Native Split Payments (`bearer: "account"`), Subaccounts, Subscriptions, split-cut refund recovery, Refunds API, timing-safe HMAC-SHA512 webhooks, DVA feature flag. |
| `packages/ai-engine/` | **Antigravity** | Read-only | Multi-provider LLM router (Groq primary + fallbacks), two-step greeting + natural intent fallback + `STOP` opt-out, anti-stuck tool guardrails, `AiRule` corrections, commerce tools. |
| `apps/api/` | **Antigravity** | Read-only (consumes `docs/API_CONTRACT.md`) | Modular Fastify v5 REST (`/api/v1/*`), Neon Auth verification + RBAC middleware, WebSocket/SSE real-time inbox broker, ConsentLog capture, R2 presigned uploads. |
| `apps/fleet/` | **Antigravity** | Read-only | `MessagingTransport` interface, hardened Baileys v7 (`@lid` resolution, Redis hot auth cache, `fromMe` manual phone reply detection, lightweight contact metadata sync), future Go `whatsmeow` / Telegram adapters. |
| `apps/workers/` | **Antigravity** | Read-only | BullMQ workers: inbound AI processor, 30-min stock reservation release, credit expiry reminders (30d/7d/24h), renewal reminders (3d), push/email notifications, Zinc morning advisor. |
| `infra/` | **Antigravity** | Read-only | Optional local Postgres/Redis Docker Compose, backup scripts, health checks. |
| `apps/web/` | **Claude** *(has live Figma connection!)* | Read-only for Antigravity (unless founder asks for wiring help) | Complete Vite + React 19 + Tailwind v4 web app built straight from `Venddly Design` in Figma: Dark-first Emerald + Light mode design system, Neon Auth UI (`@neon/neon-js/auth/react`), 11-step onboarding, Home, 3-col/mobile Inbox, Catalog (+ variants & +/- stock), Orders, Money, Settings, Buyer Tracking/Receipt, Marketing Site. |
| `apps/mobile/` *(Phase 5)* | **Claude** (`src/screens/`, `src/components/`) + **Antigravity** (`src/services/`, `src/sync/`) | Strict subfolder split | React Native + Expo companion app (push alerts with actions, camera quick-add, big stock buttons, native phone contact picker, biometric app lock, offline queue). |
| `docs/API_CONTRACT.md` | **Antigravity** (author) | Claude (reads & requests additions via notes) | Single source of truth for every REST endpoint, status code, JSON request/response shape, and WebSocket event payload. |
| `.agents/tracks/<track>/` | **Track Author** | Read-only for the other agent | Each agent creates and updates only its own track directory; both update `.agents/tracks.md` cleanly when starting/finishing tracks. |

---

## 3. Phased Build Sequence (When Each Agent Runs)

### Phase 1: Contracts & Data Foundation (Antigravity Solo - Unlocks Parallel Work)
*Goal: Lock every database model, shared TypeScript contract, brand token, and REST/WebSocket endpoint specification before UI or server routes diverge.*
- **Antigravity**:
  1. Build `packages/shared` (Figma brand color/type/spacing tokens, enums, Zod DTOs, stage-cap & credit-consumption calculators + `bun test`).
  2. Build `packages/db` (complete 29-model Prisma 7 schema using `@default(uuid(7))` and `User` mirror for `neon_auth.user.id`, `@prisma/adapter-pg` client, tenant-scoped query helpers, seed script).
  3. Write `docs/API_CONTRACT.md` (exact `/api/v1/*` endpoints + WebSocket event payloads covering all 12 flows & P0 screens).
  4. Add `infra/docker/docker-compose.local.yml` (optional local Redis 7 + Postgres 16 for offline/local testing).
- **Claude (Waiting / Optional Prep)**:
  - Review `docs/VENDDLY_MASTER_BRIEF.md` and prepare final Figma exports (logo mark PNG/SVG, any missing light-mode screenshot checks) without modifying backend folders.
- **Gate 1**: `bun install`, `prisma validate`, `prisma generate`, `bunx tsc --noEmit`, and `bun test` all pass with 0 errors.

---

### Phase 2: Parallel Core Build (Antigravity + Claude Run Simultaneously - Zero Overlap!)

#### Track 2A - Backend Engine & API (Owner: Antigravity)
1. **`packages/payments`**: Paystack Subaccounts, Native Split checkout (`bearer: "account"`), split-cut debt recovery, Subscriptions, Refunds, timing-safe webhooks, DVA flag + unit tests.
2. **`packages/ai-engine`**: Groq primary + fallback router, two-step greeting + natural intent + `STOP` opt-out, catalog/variant/delivery/cancellation tools, `AiRule` correction injection, anti-stuck loop cap + unit tests.
3. **`apps/fleet`**: `MessagingTransport` interface + hardened Baileys v7 (`@lid` fix, Redis hot auth cache, `fromMe` phone reply detection, contact name/phone-only sync).
4. **`apps/workers`**: BullMQ inbound AI worker, 30-min soft reservation release, credit/renewal reminder scheduler, notification dispatcher, Zinc daily advisor.
5. **`apps/api`**: Modular Fastify v5 server (`/api/v1/*` matching `docs/API_CONTRACT.md`), Neon Auth middleware + RBAC (`OWNER`, `SALES_REP`, `INVENTORY_MANAGER`), WebSocket/SSE live inbox broker, append-only `ConsentLog` endpoint, R2 presigned image upload, single-process `APP_MODE=all` runner for local dev.

#### Track 2B - Web App UI/UX From Figma (Owner: Claude)
1. **Design System & Shell (`apps/web/src/components/ui/`)**: Tailwind v4 setup with exact Figma tokens (Dark-first `#080B0D` + Emerald `#45F0A1`/`#12C979`/`#087A50` + full Light mode toggle, `Inter`, Lucide icons, persistent WhatsApp/AI/Credits status strip, responsive desktop sidebar + 5-tab mobile bottom nav).
2. **Auth & 11-Step Onboarding**: Neon Auth (`@neon/neon-js/auth/react`) sign-up/login with ConsentLog tick boxes -> Welcome -> Store Profile -> Link WhatsApp (8-digit pairing code default on phone, QR on desktop + Contact Sync consent) -> Greeting/Chat Mode/Pause Timer -> Quick Add Products -> Protect Personal Chats (Ignore List) -> Test AI Sandbox -> Choose Plan -> Payout Setup (skippable) -> Go Live.
3. **Core Merchant P0 Screens**:
   - Home (Needs You feed, Today's stats, Setup checklist, Zinc daily briefing)
   - Inbox (3-column desktop / 2-screen mobile + pull-up cart, Takeover/Resume AI bar, Mark as Personal, Thumbs up/down + Correct this answer -> `AiRule`)
   - Catalog (Product cards with live `Available`/`Reserved`/`Sold`, instant `-`/`+` stock buttons, Quick Add bottom sheet with variants & Made-to-Order toggle, Bulk upload + template download, Gallery/Proof-of-Work links)
   - Orders (List, Detail timeline, Manual order, Refund/Post-payout recovery, Dispute evidence upload, Stage-cap Order Needs Approval, Booking Cancelled fee breakdown)
   - Money & Billing (Split view: Sales/Paystack Settlements + Store Level Stage 1/2/3 card vs. AI Credits exact balance/usage bar, Top-up with expiry tick box, Plans & Headroom warnings, Venddly Invoices)
   - Settings & Guide (AI Assistant + Away Message, Guardrails/Hours/Delivery Zones/Cancellation Policy, Ignore List, Team RBAC, WhatsApp Connection/Reconnect, Platform Guide)
4. **Buyer & Public P0 Surfaces**:
   - No-login Order Tracking & Receipt page (`"Sold by [STORE NAME] · Payments processed by Paystack"`)
   - Marketing Landing, Features, How It Works, Pricing, Legal pages (Terms, Payments Terms, Privacy, AUP).

- **Gate 2**: Both `apps/api` + backend packages AND `apps/web` pass `bunx tsc --noEmit`, `bun test`, and `vite build` cleanly.

---

### Phase 3: Local End-to-End Integration & Verification (Joint)
- Boot single-process backend (`APP_MODE=all`) + `apps/web` locally against Neon Postgres + Neon Auth + local Redis + Paystack Test Keys + Groq API Key.
- Verify all **12 Core User Flows** end-to-end with real WhatsApp test numbers:
  1. Sign up + 11-step onboarding + ConsentLog rows written to DB.
  2. Real WhatsApp message -> Two-step greeting (`1`/`2` and natural reply) -> Personal chat stand-down & Ignore List protection.
  3. Variant selection -> Delivery zone quote -> Cancellation policy agreement -> 30-min Soft Reservation -> Paystack Split test payment -> Buyer receipt (`Sold by [Store]`) -> Stock decremented.
  4. Live Inbox WebSocket delivery -> Human Takeover -> Manual phone reply (`fromMe: true`) auto-pause -> Resume AI.
  5. AI thumbs-down -> "Correct this answer" -> rule applied on next buyer chat.
  6. Usage meter -> Headroom -> Credits -> AI fully off + optional merchant Away Message.
  7. Stage 1 cap exceeded -> "Order needs approval" flow.

---

### Phase 4: Cloud Deployment & Beta Launch (Founder + Antigravity)
- Founder provisions cloud server (Google Cloud / Hetzner) + Cloudflare Pages + Cloudflare R2 + domain DNS.
- Deploy backend natively (no Docker required) with TLS, encrypted daily DB backups to R2, Sentry error tracking, and Resend email alerts.
- Onboard initial beta cohort of real Nigerian merchants.

---

### Phase 5: Venddly Native Mobile App (`apps/mobile` - React Native + Expo)
- **Antigravity**: `apps/mobile/src/services/` (typed API client from `packages/shared`, WebSocket listener, Expo Push / FCM registration, offline action queue).
- **Claude**: `apps/mobile/src/screens/` & `apps/mobile/src/components/` (phone-optimized screens from Figma: Needs You home, fast inbox + swipe takeover, camera 15-second product add, big `+/-` stock buttons, native phone contact picker for Ignore List, biometric app lock, home widget).

---

## 4. Handoff & Sync Protocol Between Antigravity and Claude

1. **Before Starting Any Track**: Read `docs/EXECUTION_PLAN.md`, `docs/VENDDLY_MASTER_BRIEF.md`, `docs/API_CONTRACT.md` (once Phase 1 finishes), and `.agents/tracks.md`.
2. **Never Cross Ownership Lines**: If Claude needs a new backend endpoint or field in `packages/shared`, Claude logs the request in `.agents/tracks/<claude-track>/api_requests.md` (or tells the founder) and Antigravity adds it cleanly to `packages/shared` + `apps/api` + `docs/API_CONTRACT.md`.
3. **Never Auto-Commit or Deploy**: Neither agent runs `git commit`, `git push`, or deploy commands unless explicitly instructed by the founder.
4. **Verification Gate**: Every completed track must pass `bunx tsc --noEmit` and automated tests before moving to `## Completed Tracks` in `.agents/tracks.md`.
