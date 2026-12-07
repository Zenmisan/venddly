# Spec: Phase 2A - Venddly Backend Engine, Fleet, Workers & API

- **Owner**: `Antigravity`
- **Branch**: `main`
- **Status**: `In Progress`
- **Locked Paths**:
  - `package.json`
  - `packages/payments/**`
  - `packages/ai-engine/**`
  - `apps/fleet/**`
  - `apps/workers/**`
  - `apps/api/**`

## Problem Statement
Build the complete commercial backend for **Venddly** strictly adhering to `docs/VENDDLY_MASTER_BRIEF.md`, `docs/EXECUTION_PLAN.md`, and `docs/API_CONTRACT.md`, while leaving `apps/web/` 100% untouched for Claude's parallel Track 2B build.

## Technical Requirements
1. **`packages/payments` (`@venddly/payments`)**:
   - Paystack Native Split Payments (`bearer: "account"`), Subaccount CRUD (strictly prohibiting `"manual"` settlement), post-payout debt recovery math, server-side credit package pricing (never trusting client prices), Refunds API, timing-safe HMAC-SHA512 webhook verification (`crypto.timingSafeEqual`), feature-flagged DVA (`FEATURE_BANK_TRANSFER_DVA`), and unit tests.
2. **`packages/ai-engine` (`@venddly/ai-engine`)**:
   - Multi-provider LLM router (Groq primary + Agent Router / Gemini / Claude fallbacks, zero hardcoded API keys, zero mock food fallbacks).
   - Pure conversation state machine: Guardrails -> Two-step greeting (`1`/`2` AND natural buyer intent fallback) -> `STOP` opt-out -> `PERSONAL` silent stand-down -> AI-off + optional merchant plain-text Away Message.
   - Deterministic anti-stuck tool loop cap (max 3 tool rounds), `AiRule` merchant correction injection, commerce tools (catalog/variants, delivery zones, portfolio/proof-of-work, cart, 3-stage risk-cap order creation + 30-min soft reservation, handoff), and unit tests.
3. **`apps/fleet` (`@venddly/fleet`)**:
   - `MessagingTransport` interface (`BaileysTransport` implemented; ready for Go `whatsmeow`, Meta Cloud API, Telegram).
   - 2-tier Redis hot cache + debounced PostgreSQL flush for Baileys v7 auth keys (`WhatsAppAuthKey`).
   - Full `@lid` support (`remoteJidAlt` + `lidMapping.getPNForLID`, never mixing LIDs with phone numbers).
   - Deterministic `fromMe: true` manual phone reply detection via Redis `bot_sent_msg:<id>` -> auto-pause AI for store's `manualPauseMinutes`.
   - Lightweight `contacts.upsert` sync storing names + phones/LIDs only (gated on Contact Sync consent).
4. **`apps/workers` (`@venddly/workers`)**:
   - BullMQ queues & workers: inbound AI processor, outbound message sender, 30-min soft reservation expiry release, credit expiry (30d/7d/1d) & renewal (3d) reminders, notification dispatcher, Zinc morning advisor.
5. **`apps/api` (`@venddly/api`)**:
   - Modular Fastify v5 REST API implementing every route in `docs/API_CONTRACT.md`, Neon Auth session verification + `syncAuthUser` + RBAC (`OWNER`, `SALES_REP`, `INVENTORY_MANAGER`), append-only `ConsentLog` capture, raw-body Paystack webhook handler (sole authority to set `PAID`/`REFUNDED`/`DISPUTED`), WebSocket real-time broker via Redis Pub/Sub, and single-process `APP_MODE=all` entrypoint.

## Acceptance Criteria
- `bun install` succeeds cleanly.
- `bun run typecheck` passes with 0 TypeScript errors across all backend packages and apps.
- `bun test` passes all unit tests across `@venddly/shared`, `@venddly/payments`, and `@venddly/ai-engine`.
- Zero edits to `apps/web/**`. No git commits or pushes executed.
