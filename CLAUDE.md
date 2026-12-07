# Venddly - Agent & Engineering Rules

Read `docs/EXECUTION_PLAN.md`, `docs/VENDDLY_MASTER_BRIEF.md`, and `.agents/tracks.md` before starting any work.

## Multi-Agent File Ownership (Strict - No Collisions)
- **Antigravity owns**: `packages/shared/`, `packages/db/`, `packages/payments/`, `packages/ai-engine/`, `apps/api/`, `apps/fleet/`, `apps/workers/`, `infra/`, and `docs/API_CONTRACT.md`.
- **Claude owns**: `apps/web/` (built directly from the `Venddly Design` Figma file, importing shared types/tokens from `packages/shared/` and calling endpoints documented in `docs/API_CONTRACT.md`).
- **Phase 5 (`apps/mobile/`)**: Claude owns `src/screens/` & `src/components/`; Antigravity owns `src/services/` & `src/sync/`.
- Never edit files outside your assigned ownership folders unless explicitly instructed by the founder.

## Core Runtime & Stack
- **Runtime**: Default to **Bun** (`bun`, `bun install`, `bun test`, `bunx`).
- **Database**: PostgreSQL + `pgvector` on **Neon** via Prisma (`packages/db`).
- **Auth**: **Neon Auth** (Managed Better Auth: `@neon/neon-js` with `./auth`, `./auth/react`, `./auth/server` subpaths + `better-auth`, `NEON_AUTH_BASE_URL`, `VITE_NEON_AUTH_URL`). Users in `neon_auth.user` are mirrored on first authenticated request into `public.users` (`User`, `id String @id` with NO default) so Prisma never touches the `neon_auth` schema.
- **Payments**: **Paystack Native Split Payments / Subaccounts ONLY** (`bearer: "account"`). Never hold merchant funds, never build an escrow wallet, never use Paystack `"manual"` settlement. Faster payouts remain disabled at launch.
- **WhatsApp**: Linked-device companion behind `MessagingTransport` (Baileys v7 hardened with `@lid` + Redis auth cache -> Go `whatsmeow` later; future Telegram Bot API support).

## Brand & Design Rules
- Official product spelling: **Venddly** (double `d`).
- **Dark-first** (`#080B0D`) with **Emerald** (`#45F0A1`, `#12C979`, `#087A50`), White `#F7F9F8`, Grey `#B7C0BD`, plus full **Light Mode**.
- Font: `Inter`. Icons: Lucide (1.5 px stroke).
- **Zero raw emojis** in UI chrome and **zero em-dashes** in copy or docs.
- **Zinc** is Venddly's own platform AI (demo + advisor/support). Every merchant names their own WhatsApp store AI.

## Strict Workspace Policies
1. **Never** run `git commit`, `git push`, or cloud deployment commands unless explicitly instructed by the founder.
2. Always follow **Ralph's Method**: create `.agents/tracks/<track_name>_<YYYYMMDD>/` (`spec.md` + `plan.md`) and track status in `.agents/tracks.md`. Every track MUST declare **Owner**, **Branch**, and **Locked Paths** before editing any files.
3. Store all requested Markdown documentation directly inside `docs/` in this repository.
4. Keep every database query strictly scoped by `storeId` (tenant isolation) and log all legal acceptances to the append-only `ConsentLog`.
