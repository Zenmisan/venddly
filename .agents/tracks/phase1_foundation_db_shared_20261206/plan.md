# Plan: Phase 1 - Venddly Monorepo Foundation

- **Owner**: `Antigravity`
- **Branch**: `main`
- **Status**: `Completed`
- **Locked Paths (Released)**: `package.json`, `packages/shared/**`, `packages/db/**`, `infra/docker/**`, `docs/API_CONTRACT.md`

## Tasks
- [x] Register Phase 1 track in `.agents/tracks.md` with explicit Owner, Branch, and Locked Paths.
- [x] Scaffold `packages/shared` (brand tokens, domain constants, Zod 4 schemas, stage-cap & credit consumption logic, `@lid` separation, server-enforced order transitions, unit tests).
- [x] Scaffold `packages/db` (29-model Prisma 7 PostgreSQL + pgvector + pg_trgm schema using `@default(uuid(7))` and `User.id String @id` with no default for `neon_auth.user.id`, `@prisma/adapter-pg` client, tenant-scoped guard helpers).
- [x] Write `docs/API_CONTRACT.md` (`/api/v1/*` REST endpoints + WebSocket real-time event payloads, opaque string `userId`).
- [x] Add optional local dev compose (`infra/docker/docker-compose.local.yml`) and update root workspace `package.json` scripts.
- [x] Verify with `bun install`, `bun run db:validate`, `bun run db:generate`, `bun run typecheck`, and `bun test`.

## Verification Results
- `bun run db:validate`: Passed (`The schema at prisma/schema.prisma is valid`).
- `bun run db:generate`: Passed (Prisma Client v7.10.1 generated).
- `bun run typecheck`: Passed (0 errors in `packages/shared` and `packages/db`).
- `bun test packages/shared/src`: 19 pass, 0 fail, 54 assertions.
