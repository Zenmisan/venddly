# Spec: Phase 1 - Venddly Monorepo Foundation (Shared Contracts, DB Schema & API Contract)

- **Owner**: `Antigravity`
- **Branch**: `main` (founder controls git branches/commits; switchable to `feat/phase1-foundation` on founder request)
- **Status**: `Planned - Awaiting Founder Green Light`
- **Locked Paths**:
  - `package.json`
  - `packages/shared/**`
  - `packages/db/**`
  - `infra/docker/**`
  - `docs/API_CONTRACT.md`

## Problem Statement
Before parallel Phase 2 work begins (`Antigravity` on backend/fleet/workers/payments/ai-engine and `Claude` on `apps/web/` from Figma), we must lock the shared contracts, database schema, and API/WebSocket specification so both agents build against identical types with zero file collisions.

## Technical Requirements
1. **`packages/shared`**:
   - Venddly brand design tokens (Dark-first `#080B0D`, Emerald `#45F0A1`/`#12C979`/`#087A50`, Light mode tokens, Inter typography, 8px scale).
   - Domain enums & constants: 5 plan tiers (`FREE`, `STARTER`, `PRO`, `PAYG`, `ENTERPRISE`), headroom percentages (`0%`, `7%`, `10%`, `3%`), 3 new-store risk stages (`NEW`, `BUILDING`, `TRUSTED`) with placeholder caps, conversation states, manual-reply pause presets, RBAC roles (`OWNER`, `SALES_REP`, `INVENTORY_MANAGER`), cancellation fee categories, legal consent document types.
   - Shared Zod validation schemas & DTO types for Onboarding, Store Profile, Products + Variants, Delivery Zones, Ignore List, AI Rules, Orders, Billing, Settlements, and Consent Logging.
   - Pure helper utilities (Naira/Kobo currency formatting, phone normalization, stage-cap evaluation, credit consumption order calculator).
2. **`packages/db`**:
   - Production Prisma 7 schema (`prisma/schema.prisma`) managing `public` only (`schemas = ["public"]`), targeting PostgreSQL 16 + `pgvector`.
   - **ID Format**: Native Prisma 7 UUIDv7 via `@id @default(uuid(7))` across all 28 internal models, EXCEPT `User.id` which is `id String @id` with NO default (always explicitly copied from `neon_auth.user.id` so orphaned unlinked users cannot be created silently).
   - **Neon Auth Reference Strategy**: Neon Auth manages `neon_auth.user` inside the `neon_auth` PostgreSQL schema (consumed via `@neon/neon-js` with `./auth`, `./auth/react`, `./auth/server` subpaths). Prisma maintains a lightweight `User` (`public.users`) mirror table whose `id` (`String @id`, no default) is explicitly set from `neon_auth.user.id` on authenticated API requests. All internal user foreign keys (`StoreMember.userId`, `ConsentLog.userId`, `PushToken.userId`, `Notification.userId`) point to `public.users(id)` so Prisma migrations never collide with `neon_auth.*` and local dev/tests work identically offline.
   - **Exact 29 Models**:
     1. `User`
     2. `Store`
     3. `StoreMember`
     4. `WhatsAppConnection`
     5. `WhatsAppAuthKey`
     6. `SyncedContact`
     7. `IgnoredContact`
     8. `Product`
     9. `ProductVariant`
     10. `DeliveryZone`
     11. `AiRule`
     12. `Customer`
     13. `Conversation`
     14. `Message`
     15. `Cart`
     16. `CartItem`
     17. `Order`
     18. `OrderItem`
     19. `SoftReservation`
     20. `Refund`
     21. `Dispute`
     22. `Subscription`
     23. `CreditLedgerEntry`
     24. `SettlementRecord`
     25. `VenddlyInvoice`
     26. `ConsentLog`
     27. `Notification`
     28. `PushToken`
     29. `AdvisorBriefing`
   - Singleton `@prisma/adapter-pg` client with SSL & pool resilience (`src/client.ts`) + tenant-scoped helper utilities (`storeId` isolation).
3. **`docs/API_CONTRACT.md`**:
   - Complete `/api/v1/*` REST endpoint specification + WebSocket event catalog referencing `packages/shared` DTO names so `Claude` can wire `apps/web/` cleanly in Phase 2.
4. **Local Infra**:
   - Optional local Docker Compose (`infra/docker/docker-compose.local.yml`) for local PostgreSQL 16 (`pgvector`) + Redis 7.

## Acceptance Criteria
- `bun install` succeeds cleanly across workspaces.
- `bun --cwd packages/db prisma validate` and `bun --cwd packages/db prisma generate` pass with 0 errors.
- `bunx tsc --noEmit` passes with 0 TypeScript errors across `packages/shared` and `packages/db`.
- Automated unit tests (`bun test`) pass for shared helpers (credit consumption order, stage cap evaluator, phone normalization).
- `docs/API_CONTRACT.md` covers all P0 flows and screens.
- No git commits or pushes executed.
