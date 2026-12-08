# Venddly - Unified Engineering, Product, UX & Legal Master Blueprint

> **Document Purpose**: Single source of truth for **Venddly** (formerly VendorMind). Consolidates the backend/infrastructure architecture audit, the finalized **Venddly UI/UX Plan (90 screens, 12 flows, 22 gaps, Figma dark & light modes)**, and the **Venddly Legal Pack (8 draft parts for Nigerian lawyer review)** so engineering (Antigravity + Claude + Founder) can execute cleanly into the new private `venddly` monorepo with zero ambiguity.

---

## 1. Brand Identity & Core Product Decisions (Locked)

- **Official Name**: **Venddly** (double `d`).
- **Brand Visual System (Synced 1:1 with Figma "Vendly Design")**:
  - **Logo**: Emerald "V" mark (`venddly-logo-mark-4x.png`, transparent bg) + "Venddly" wordmark.
  - **Theme**: Follows the device light/dark setting, falling back to **Dark** (`#10231F` dark canvas, `#F7F7F1` light canvas).
  - **Colors**: Defined in `@venddly/shared` (`VENDDLY_COLORS`): Light accent `#00664E` / Dark accent `#62DBAD`, surfaces `#FFFFFF` / `#182C28`, semantic success/warning/danger tokens.
  - **Typography**: `DM Sans` for headings, `Inter` for body (spacing `4, 8, 12, 16, 24, 32, 48`, radius `10, 16, 999`, Lucide 1.5 px stroke icons, zero raw emojis in UI chrome, zero em-dashes in copy).
- **AI Providers & Email**:
  - **Direct Live LLM Keys**: Groq primary (`openai/gpt-oss-120b` / `openai/gpt-oss-20b`) -> Gemini (`gemini-2.5-flash`) -> Claude (`claude-sonnet-4-6`). No Agent Router proxy.
  - **Transactional Email**: Gmail SMTP via Google App Password (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) with a merchant test-email flow instructing recipients to mark as Not Spam if needed.
- **AI Naming**:
  - **Zinc** = Venddly's own platform AI (marketing demo agent + in-app Business Advisor & Support Helper for merchants).
  - **Merchant Store AI** = 100% customizable per merchant; buyers see the merchant's store name and chosen AI name.
- **Auth**: **Neon Auth** (Managed Better Auth natively integrated with Neon Postgres `neon_auth` schema via `@neon/neon-js` (`./auth`, `./auth/react`, `./auth/server`) and `better-auth/node`, using `NEON_AUTH_BASE_URL` and `VITE_NEON_AUTH_URL`).
- **Repository & Ownership**: Closed-source commercial SaaS in a fresh private monorepo at `/home/zenmi/Projects/vendly` (local development first; founder will provision the cloud server when ready).
- **Workspace Rules**: Never execute `git commit`, `git push`, or cloud deployment commands automatically unless explicitly instructed by the founder. Follow Ralph's Method (`.agents/tracks.md` + `.agents/tracks/<track>/`).

---

## 2. Surfaces & Multi-App Architecture

| Surface | Users | Role / Job | Priority |
|---|---|---|---|
| **Marketing Site** | Prospects | Landing, Features, How it works, Pricing, About, Blog, Help, Contact, Privacy, Terms | P0 (core 4), P1 (rest) |
| **Merchant Web App** | Owner, Sales Rep, Inventory Manager | Full control room (phone-first responsive at launch + 3-column desktop inbox, catalog, bulk upload, billing, analytics, settings) | P0 |
| **Merchant Native Mobile App (Expo)** | Owner, Staff | Fast-response pocket companion (push alerts with quick actions, camera product add, big +/- stock buttons, native phone contact picker for Ignore List, biometric app lock, home widget) | P1 (Phase 5) |
| **WhatsApp Buyer Experience** | End-Buyers | Two-step greeting, browsing, variants, cart, delivery quotes, cancellation agreement, Paystack link, receipt, handoff, away message | P0 |
| **Buyer Tracking & Receipt Page** | End-Buyers | No-login order status tracker + receipt clearly showing `"Sold by [STORE NAME]"` | P0 |
| **Storefront Page (`venddly.shop/slug`)** | End-Buyers | Link-in-bio catalog checking out through WhatsApp | P1 |
| **Venddly Internal Admin** | Venddly Team | Merchant list, WhatsApp fleet health, disputes/chargebacks, AI cost monitor, Consent Log viewer | P1 |

**Roles (RBAC - hidden until merchant invites first teammate)**:
- `OWNER`: Full access (money, payouts, plan, team, settings, inbox, orders, catalog).
- `SALES_REP`: Inbox, orders, customers only.
- `INVENTORY_MANAGER`: Catalog and live stock only.

---

## 3. WhatsApp Engine, Baileys v7 Hardening & 50,000-Merchant Scale Path

### 3.1 Merchant Reality
Target Nigerian merchants already built their customer base on their **own personal WhatsApp number** (also used for family and friends). Standard Meta Cloud API disables the mobile WhatsApp app on that number, and Meta Coexistence is currently restricted for Nigeria (`+234`). Therefore, Venddly uses a **Linked-Device Companion Engine** behind a clean `MessagingTransport` interface (which also supports future **Telegram Bot API** and optional **Official Meta Cloud API** for Pro brands with dedicated business SIMs).

### 3.2 Critical Bugs in VendorMind v1 to Fix in Venddly v2
1. **Baileys v7 `@lid` Silent Drop (`src/fleet/worker.ts:189`)**: v1 ignores any DM not ending in `@s.whatsapp.net`. Upgrade to `@whiskeysockets/baileys >= 7.0.0-rc14` (or stable `7.x`), accept both `@s.whatsapp.net` and `@lid`, resolve via `msg.key.remoteJidAlt` and `sock.signalRepository.lidMapping.getPNForLID(...)`, and store both `whatsappLid` and `phoneNumber` on `Customer`.
2. **PostgreSQL Auth Write Storm (`src/fleet/auth.ts`)**: v1 runs an individual DB query per Signal key read/write. Replace with a **Redis hot cache + debounced batched PostgreSQL persistence** (cuts DB queries by >98%).
3. **Zero Auth Middleware & Hardcoded Keys**: Enforce Better Auth / JWT + RBAC on every `/api/v1/*` route, use UUIDv7/CUID2 public IDs, and remove all hardcoded fallback keys (`ai.service.ts`, `bmoni.service.ts`).
4. **Reference Engine Lineage**: Keep WXATA socket stability options + add WXATA-style Redis/WebSocket real-time event broker; apply Levanter-style clean session teardown & modular middleware (clean-room proprietary implementation, zero GPL code copied).

### 3.3 Infrastructure & 50,000-Merchant RAM Scaling Roadmap
- **AI & Commerce Backend**: 100% shared multi-tenant engine (strict `vendorId` tenant isolation; never 1 AI instance per merchant). Run as **1 unified modular Bun process (~120-180 MB RAM)** at launch (`MODE=all | api | worker | fleet`), splitting only as traffic scales.
- **No Docker Required in Production**: Run Bun, PostgreSQL 16, and Redis 7 natively on Linux (or managed Neon + Upstash) to eliminate container daemon RAM overhead.

| Stage | Merchant Count | Transport Engine | Socket RAM / Merchant | Total System RAM | Hosting |
|---|---|---|---|---|---|
| **Stage 1: Beta** | 0 - 500 | Hardened **Baileys v7** (Bun + Redis auth cache) | ~15-25 MB | **4 - 8 GB** | **Google Cloud ($300 / 90-day Free Trial)** -> or Hetzner CAX21 (8 GB ~EUR 7/mo) |
| **Stage 2: Growth** | 500 - 10,000 | Swap ONLY socket service to **Go (`whatsmeow`)** (core app stays 100% Bun/TS) | **~1.5-2.5 MB** (10x less!) | **16 - 32 GB** | **1x Hetzner AX42 Dedicated (64 GB ~EUR 46/mo)** |
| **Stage 3: Scale** | 10,000 - 50,000 | Sharded **Go (`whatsmeow`)** + optional **Official Meta Cloud API** (0 MB socket RAM) | ~2 MB (Go) / 0 MB (Meta) | **~100-150 GB** sockets + 32 GB DB/API | **3-4 Dedicated VPS nodes + Egress IPs (~$250-$500/mo)** |

- **Frontend Hosting**: Cloudflare Pages ($0 unlimited bandwidth).
- **Object Storage & Daily Backups**: Cloudflare R2 (10 GB free, $0 egress) for product photos, voice notes, and encrypted `pg_dump` backups.
- **Catalog Search Optimization**: Default to PostgreSQL Full-Text Search + `pg_trgm` fuzzy matching ($0 embedding cost, minimal RAM) with optional 512-dim `pgvector` embeddings.

---

## 4. Payments, Paystack Splits, Risk Stages & Legal Compliance

> **Dropped Completely**: BMONI, Monnify, Nomba, `ethers`, and any in-app withdrawable merchant wallet or escrow holding.

### 4.1 Two Completely Separate Money Flows (CBN / FCCPA Compliance)
1. **Loop A (Merchant -> Venddly)**: Monthly subscriptions and closed-loop AI credit top-ups paid via Paystack into Venddly's account. Credits are displayed as an **exact credit number** (never Naira), cannot be withdrawn or transferred, and expire after `[90]` days (with 30d / 7d / 24h reminders and explicit checkout tick box). Venddly issues **Venddly invoices** exclusively for these fees.
2. **Loop B (Buyer -> Merchant)**: Customer purchases paid via **Paystack Native Split Payments (Subaccounts)**. Paystack splits Venddly's platform commission to Venddly and settles the merchant's share **directly to the merchant's bank account**. Venddly NEVER holds merchant sales funds. Receipts clearly state `"Sold by [STORE NAME] · Payments processed by Paystack"`.

### 4.2 Locked Payment & Risk Rules
- **Subaccount Onboarding Fields**: Business name, bank, account number (name-verified via Paystack). No personal ID (NIN/BVN/CAC) collected by Venddly unless Paystack later mandates it.
- **Paystack Processing Fee**: **Venddly carries the Paystack fee inside Venddly's cut** (`bearer: "account"`).
- **Faster Payouts**: **Paused / NOT offered at launch** (avoids CBN lending/factoring licensing risk and working capital exposure; Paystack T+1 is already free).
- **Do NOT Use Paystack `"manual"` Settlement**: Must remain direct Paystack -> Subaccount bank settlement.
- **3-Stage New-Store Risk Controls** *(placeholders tunable with real order data; settlement delay pending Paystack confirmation)*:
  - **Stage 1 (New - from first sale)**: Weekly settlement (if Paystack confirms `settlement_schedule`), max `₦100,000` open orders, max `₦50,000` single item. Orders above cap trigger `"Order needs approval"` / split-payment handling.
  - **Stage 2 (Building - after 5 clean orders & 14 days)**: Next-day (T+1), max `₦500,000` open orders, max `₦200,000` single item.
  - **Stage 3 (Trusted - after 25 clean orders & 60 days)**: Next-day (T+1), no caps.
  - Any dispute/chargeback demotes the store by 1 stage.
- **Refund Recovery After Payout**: Set-off by raising Venddly's split cut on future orders (`transaction_charge` / `percentage_charge` override), saved card charge if agreed, pause payouts/AI/account, 14-day written notice & actual recovery costs (no arbitrary penalty).
- **Dedicated Bank Transfer Account (DVA)**: Build behind a **feature flag** (disabled at launch until Paystack + lawyer confirm direct subaccount settlement).
- **Service Cancellation Fees & Deposits**: Configurable per product/service (made-to-order once work starts; sourcing once supplier paid; bookings with free-cancel window; repairs parts + diagnostic; started delivery = non-refundable dispatch fee). Buyer MUST see and agree in WhatsApp chat before paying. **Zero fee applies** if merchant cancels, misses deadline, or sends wrong/damaged item.
- **Append-Only Legal Consent Log**: Store `merchantId`, `userId`, `documentType`, `documentVersion`, `acceptedAtUtc`, `screenName`, `wordingShown`, `ipAddress`, `userAgent` for account life + 6 years (covering Sign-up Terms, Contact Sync consent, Go Live acknowledgment, Bank/Payments Terms, Credit Expiry tick box, Auto-Renew consent).

---

## 5. Plans, Credits, Headroom & AI Cost Economics

### 5.1 Plan Structure & Consumption Rules
- **Tiers**: `Free` (1 number, 10 products, 50 AI convos/mo), `14-Day Pro Trial` (no card, drops to Free), `Starter` (~7% headroom), `Pro` (~10% headroom + bonus credits, cheaper credit rate, extra team seats, priority support, full insights history), `Pay As You Go` (~3% headroom, exact credit number shown - NEVER percentage, full features above minimum balance, falls back to Free below minimum), `Enterprise` (contact-us custom contract).
- **Consumption Order**: `1. Monthly plan allowance` -> `2. Held credits (safety net)` -> `3. Headroom (borrowed from next cycle)` -> `4. Paid features & AI pause`.
- **When AI Pauses / Off**: **AI turns fully OFF** (no stripped-down AI replies). Merchant receives fast alerts to reply by hand, plus an optional merchant-written static **Away Message** (plain text, sent once per chat). Always-free core features (never locked): inbox & manual replies, orders, ignore list, customers, platform guide, support.
- **Renewals & Switching**: Auto-renew by default (3-day reminder + perk) with manual option. Canceling sub keeps access until period end; credits persist across subscribing/canceling/returning.

### 5.2 Real AI Cost Baseline (For Finalizing Pricing)
- Primary LLM: Groq `llama-3.3-70b-versatile` (~$0.59/1M input, ~$0.79/1M output) + Groq Whisper Turbo (~$0.04/hr audio).
- Typical 8-12 message sales conversation (~8k input + 1.2k output tokens) = **~$0.006 (~₦9-₦11)** raw LLM cost; with fallback & infra buffer = **~₦12-₦18 per full conversation**.
- Suggested safe starting bands: Starter (300 convos) at ~₦7,500-₦10,000/mo; Pro (1,500 convos) at ~₦30,000-₦40,000/mo (or 1,000 convos at ~₦20,000-₦25,000/mo); PAYG at ~₦25-₦35/credit (with subscriber credit discount at ~₦20/credit).

---

## 6. Finalized UX Flows, AI Guardrails & P0 Product Gaps

### 6.1 Finalized 9-Step Onboarding Order (Locked in `@venddly/shared`)
*(Welcome is a screen before step 1. Phone verification was removed because linking WhatsApp proves number ownership. New stores start on the trial and choose a paid plan later.)*
1. `create-account` (Required: name, email, password, selling phone number for info only, plus Part 8 legal consent tick boxes)
2. `store-profile` (Required: store name; optional AI name, what you sell, delivery areas)
3. `link-whatsapp` (Required: phone number prefilled from step 1 and editable; 8-character pairing code default on phones, QR on desktop)
4. `protect-chats` (Optional: contact-sync consent + Ignore List so personal chats stay untouched)
5. `products` (Skippable: quick add products with R2 photo upload, stock count or Made-to-Order, variants, or Excel template)
6. `ai-personality` (Skippable: AI name, tone `Friendly | Professional | Playful | Pidgin-friendly`, greeting & chat mode, manual-reply pause timer)
7. `payout` (Skippable: bank code, 10-digit NUBAN resolved via Paystack + subaccount setup)
8. `test-ai` (Skippable: live practice sandbox chat with your store AI, nothing sent to customers)
9. `go-live` (Review + go-live acknowledgment tick box -> Home with setup checklist for anything skipped)

### 6.2 AI Conversation Engine & P0 Gaps Now Included in Core Build
- **Two-Step Smart Greeting + Natural Fallback**: Supports both explicit `"1 for shop, 2 for personal"` (from Legal Pack Part 6A) AND natural intent detection (so if a buyer skips typing "1" and immediately asks *"How much is Ankara size 12?"*, the AI seamlessly engages as shop without looping). Supports buyer `"STOP"` opt-out command.
- **Deterministic Manual-Reply Detection (`fromMe: true`)**: Every bot-sent WhatsApp `messageId` is stored in Redis (`bot_sent_msg:<id>`, TTL 5m); any `fromMe` event not in Redis pauses AI in that thread for the merchant's configured timer.
- **P0 Gaps Integrated into Venddly v2 Scope**:
  - **AI Quality Control**: Thumbs up/down on AI replies, **"Correct this answer"** saving directly into merchant `AiRule` / Knowledge Base.
  - **Delivery Zones & Business Hours**: Area-based fees, pickup option, free-delivery threshold, and off-hours rules so AI never promises 3 AM same-day delivery.
  - **Product Variants**: Size, color, length, each with independent price and live stock count (`Available` / `Reserved` / `Sold` + quick `-` / `+` buttons).
  - **Proof-of-Work & Service Bookings**: Gallery photos + external Google Drive/Instagram/website portfolio links + service cancellation/deposit agreements.
  - **Low-End Phone & Slow-Data Ergonomics**: 44 px tap targets, skeleton loaders, compressed R2 images, offline banner + queued actions.

---

## 7. New Private Monorepo (`venddly`) Blueprint & Database Entities

```text
venddly/
├── apps/
│   ├── api/                 # Fastify v5 REST (/api/v1/*) + WebSocket/SSE broker + Auth/RBAC
│   ├── fleet/               # MessagingTransport (Baileys v7 -> Go whatsmeow -> Meta/Telegram)
│   ├── workers/             # BullMQ (AI Agent, Stock Reservations, Notifications, Billing/Expiry, Advisor)
│   ├── web/                 # Dark-first + Light React/Vite Marketing + Merchant App + Buyer Tracking/Storefront
│   └── mobile/              # React Native + Expo iOS/Android Companion App (Phase 5)
├── packages/
│   ├── db/                  # Prisma schema (UUIDv7), migrations, tenant-scoped helpers, ledger
│   ├── shared/              # Zod schemas, API types, copy/microcopy dictionary (i18n-ready for Pidgin)
│   ├── ai-engine/           # Multi-provider LLM router, state machine, commerce tools, guardrails
│   └── payments/            # Paystack Split Payments, Subaccounts, Subscriptions, Refunds, DVA (flagged)
├── docs/                    # Architecture, UI/UX Plan, Legal Pack, Runbooks
└── .agents/                 # Ralph's Method tracks.md + tracks/
```

### Core Production Prisma Models (`packages/db` - 29 Models, `@default(uuid(7))`)
- **Auth User Reference Pattern**: Neon Auth manages `neon_auth.user` inside the `neon_auth` PostgreSQL schema. Prisma manages only the `public` schema (`schemas = ["public"]`) and maintains a lightweight `User` (`public.users`) mirror table keyed by `id String @id` (NO `@default(...)` - always explicitly copied from `neon_auth.user.id`, upserted automatically by API auth middleware so foreign keys work cleanly on both Neon Cloud and local Postgres without Prisma touching `neon_auth.*`). All other 28 internal models use `@id @default(uuid(7))`.
- **All 29 Models**: `User`, `Store`, `StoreMember` (RBAC), `WhatsAppConnection`, `WhatsAppAuthKey`, `SyncedContact` (names + phones only, never messages), `IgnoredContact`, `Product`, `ProductVariant`, `DeliveryZone`, `AiRule` (corrections & FAQs), `Customer` (with `whatsappLid` + `phoneNumber` + `optOut`), `Conversation` (state: `NEW | AWAITING_INTENT | BUSINESS_ACTIVE | PERSONAL | PAUSED | HANDOFF`), `Message`, `Cart`, `CartItem`, `Order` (with stage cap approval status & cancellation policy snapshot), `OrderItem`, `SoftReservation`, `Refund`, `Dispute` (chargeback + evidence), `Subscription`, `CreditLedgerEntry` (append-only, with `expiresAt`), `SettlementRecord`, `VenddlyInvoice`, `ConsentLog` (append-only, 6-year retention), `Notification`, `PushToken`, `AdvisorBriefing`.

---

## 8. Immediate Next Steps & External Actions

### Founder External Actions (In Parallel While Engineering Starts)
1. Send the Paystack Platform & Split Payments email via `paystack.com/contact/sales` (to confirm `settlement_schedule`, subaccount KYC, split refunds, recurring billing, and DVA).
2. Rename the Figma file from `Vendly Design` to `Venddly Design` and confirm the wordmark font/file if available.
3. Send the Legal Pack PDF to a Nigerian commercial/tech lawyer (confirm CBN split boundary, closed-loop credit expiry, NDPA contact sync, VAT, and liability clauses).

### Engineering Execution Readiness (Antigravity + Claude)
All architecture, brand, UX, legal, and auth decisions are now locked:
- **Auth**: **Neon Auth** (Managed Better Auth on Neon Postgres).
- **Local Private Monorepo**: Prepared and ready for building at `/home/zenmi/Projects/vendly` (no feature code written yet; awaiting founder's green light to begin Phase 1).
- **Development Flow**: Build and verify locally first; founder will set up the cloud server when ready to deploy beta.
