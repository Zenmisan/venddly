# Plan: Phase 3 Backend Hardening & Automated Email Delivery

1. Add `nodemailer` to `apps/workers/package.json` and create shared `apps/workers/src/mailer.ts` exported from `@venddly/workers`.
2. Re-export mailer in `apps/api/src/lib/mailer.ts`, wire automated emails in:
   - `apps/workers/src/maintenanceWorkers.ts` (credit expiry 30d/7d/1d + 3-day subscription renewal reminders)
   - `apps/fleet/src/baileysTransport.ts` (WhatsApp logged-out disconnect alert)
   - `apps/api/src/routes/moneyAndPublic.ts` (team invite email)
3. Add public route rate limiter in `apps/api/src/index.ts` and create production `infra/docker/Dockerfile.backend` + `.dockerignore`.
4. Expand `apps/api/src/api.test.ts` with tests for 500 error masking, `#15`-`#17` routes, and rate limiting.
5. Sync `docs/VENDDLY_MASTER_BRIEF.md` with finalized 9-step onboarding, Figma palette, direct Groq/Gemini/Claude keys, and Gmail SMTP.
6. Verify:
   - `bun install`
   - `bun run typecheck`
   - `bun run test`
   - `bun --cwd apps/web test`
