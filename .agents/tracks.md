# Venddly - Agent Tracks

> **Track Registration Rule**: Every track MUST specify `Owner`, `Branch`, and `Locked Paths` before any agent edits files.

## Active Tracks

- [phase2b-web-foundation](tracks/phase2b_web_foundation_20261206/)
  - **Owner**: `Claude`
  - **Branch**: `main`
  - **Status**: `In Progress`
  - **Locked Paths**: `apps/web/**`, `.agents/tracks/phase2b_web_foundation_20261206/**`
  - **Summary**: Phase 2B Milestone 1, web app foundations: Vite + React 19 + Tailwind v4 scaffold, dark/light theme tokens, app shell (sidebar, bottom tabs, status strip), routing for all P0 areas, typed API client + mock adapter matching `docs/API_CONTRACT.md`, base UI components. Screens follow once the Figma file is synced. Backend requests go in `api_requests.md` in this track.

- [vendormind-design-port](tracks/vendormind_design_port_20261208/)
  - **Owner**: `Claude`
  - **Branch**: `main`
  - **Status**: `In Progress`
  - **Locked Paths**: `apps/web/**`, `docs/VENDORMIND_DESIGN_STUDY.md`, `.agents/tracks/vendormind_design_port_20261208/**`
  - **Summary**: Replica of VendorMind's design (copied CSS, components and page markup), rebranded as Venddly and wired to Venddly's screens, data and flows. Founder rejected the "interpretation" approach on 2026-12-08.

- [category-rules](tracks/category_rules_20261215/)
  - **Owner**: `Claude` (research + web), `Antigravity` (shared, API, AI)
  - **Branch**: `main`
  - **Status**: `In Progress`
  - **Locked Paths**: Claude: `docs/CATEGORY_RULES.md`, `.agents/tracks/category_rules_20261215/**`, web paths under the existing `apps/web/**` lock. Antigravity: `packages/shared/**`, `packages/db/**`, `apps/api/**`, `apps/workers/**` for A1 to A4.
  - **Summary**: Researched rules for regulated product categories (banned, allowed with proof, documents, age limits, listing fields), then category picker and proof upload on web, and proof and age enforcement in the API and AI.

- [store-brief](tracks/store_brief_20261216/)
  - **Owner**: `Claude` (web), `Antigravity` (AI prompt and greeting, requests #47 to #50)
  - **Branch**: `main`
  - **Status**: `In Progress`
  - **Locked Paths**: Claude: `apps/web/**` (existing lock), `.agents/tracks/store_brief_20261216/**`. Antigravity: `packages/ai-engine/**` for #47 to #50.
  - **Summary**: Store brief page (greeting, about, buyer Q&A, first-message preview), plus a branded default greeting, WhatsApp-safe formatting, and merchant text kept below platform rules.

## Completed Tracks

- [phase3c-advisor-insights-search](tracks/phase3c_advisor_insights_search_20261208/) *(Owner: Antigravity | Branch: main)* - Implemented #24 (Home `salesLast7Days`, `funnel7d`, `todaySalesChangePct`) and #25 (Daily AI Briefing sweep + `POST /advisor/ask`, 7d/30d `GET /insights` + `POST /insights/ask` charging 1 AI usage unit, 512-dim `pgvector` semantic `searchCatalog` with keyword fallback, BullMQ `embedProductWorker`, and `aiIndexedCount` / `productCount` on Catalog). Verified: `0` TS errors, `44/44` backend + `171/171` web tests passing.

- [phase3-backend-hardening](tracks/phase3_backend_hardening_20261208/) *(Owner: Antigravity | Branch: main)* - Shared Gmail SMTP mailer wired into credit-expiry (30d/7d/1d), 3-day renewal reminders, WhatsApp disconnect alerts, and team invites; per-IP public endpoint rate limiter; production `Dockerfile.backend`; expanded API security tests (`40/40` backend + `114/114` web tests passing, `0` TS errors); Master Brief synced.

- [phase2d-api-completion-tests](tracks/phase2d_api_completion_tests_20261207/) *(Owner: Antigravity | Branch: main)* - Wired final 4 API contract routes (R2 SigV4 upload-url, Customers CRM, Stage-cap approval, Dispute evidence), Fastify HTTP security/contract tests, and 1-command local DB seed (`0` TS errors, `36/36` backend + `53/53` web tests passing).
- [phase2c-api-requests-sync](tracks/phase2c_api_requests_sync_20261207/) *(Owner: Antigravity | Branch: main)* - Resolved all 9 open items in Claude's `api_requests.md` + synced `VENDDLY_COLORS`, `VENDDLY_RADIUS`, `VENDDLY_SPACE`, and DM Sans/Inter tokens 1:1 with Figma (`0` TS errors, `30/30` backend + `36/36` web tests passing).
- [phase2a-backend-engine](tracks/phase2a_backend_engine_20261206/) *(Owner: Antigravity | Branch: main)* - Phase 2A Backend Engine completed & verified (0 TS errors across all 7 backend packages, 30/30 passing tests): `@venddly/payments`, `@venddly/ai-engine`, `@venddly/fleet` (Baileys v7 + Redis auth cache + `@lid` + `fromMe` auto-pause), `@venddly/workers`, and `@venddly/api` (Fastify v5 + Neon Auth + RBAC + WebSocket broker + Paystack webhooks).
- [phase1-foundation-db-shared](tracks/phase1_foundation_db_shared_20261206/) *(Owner: Antigravity | Branch: main)* - Phase 1 Foundation completed & verified: `@venddly/shared` (Zod 4, tokens, stage caps, usage order, LID guard, 19 passing tests), `@venddly/db` (29-model Prisma 7 `@default(uuid(7))` schema + `User.id String @id` Neon Auth mirror), `docs/API_CONTRACT.md`, and `infra/docker/docker-compose.local.yml`.
- Multi-agent execution plan and file-ownership matrix (`docs/EXECUTION_PLAN.md`).
- Repo initialization and master blueprint sync (`docs/VENDDLY_MASTER_BRIEF.md` + `docs/reference/`).
