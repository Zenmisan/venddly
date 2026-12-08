# Spec: Phase 3 Backend Hardening & Automated Email Delivery

- **Owner**: Antigravity
- **Branch**: `main`
- **Locked Paths**: `apps/workers/**`, `apps/fleet/**`, `apps/api/**`, `infra/**`, `docs/VENDDLY_MASTER_BRIEF.md`, `.agents/tracks/phase3_backend_hardening_20261208/**`

## Problem Statement
1. Gmail SMTP delivery currently only runs on `POST /notification-preferences/test-email`. Automated Legal Pack notifications (30d/7d/1d credit expiry warnings, 3-day subscription renewal reminders, WhatsApp disconnect alerts, and team invites) need to send real emails via the shared Gmail SMTP mailer.
2. Public API endpoints (`/api/v1/public/*`, `/api/v1/banks`, `/api/v1/billing/plans`) need rate limiting, and the monorepo needs a production `Dockerfile` for Railway/Render/VPS deployment.
3. Newly added `#15`-`#17` routes and the global 500 error masker need automated HTTP tests, and `docs/VENDDLY_MASTER_BRIEF.md` needs syncing with the finalized architecture (9-step onboarding, Figma tokens, direct Groq/Gemini/Claude keys, Gmail SMTP).

## Acceptance Criteria
- Shared Gmail SMTP mailer in `apps/workers/src/mailer.ts` used by `apps/api`, `apps/workers`, and `apps/fleet` (with `SPAM_WHITELIST_NOTICE` and graceful no-op when SMTP env vars are unset).
- `maintenanceWorkers.ts` sends real 30d/7d/1d credit expiry and 3-day renewal reminder emails; `POST /team/invite` sends invite emails; WhatsApp logout sends disconnect alert emails.
- Public rate limiter middleware protects public endpoints with `429 RATE_LIMITED`.
- Production `infra/docker/Dockerfile.backend` builds and runs `APP_MODE=all|api|worker|fleet`.
- `api.test.ts` covers error masking, `#15`-`#17` endpoints, and rate limiting.
- `docs/VENDDLY_MASTER_BRIEF.md` reflects finalized decisions with zero em-dashes.
- `bun run typecheck`, `bun run test`, and `bun --cwd apps/web test` all pass with 0 errors.
