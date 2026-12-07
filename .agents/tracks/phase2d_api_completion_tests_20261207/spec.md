# Spec: Phase 2D - Final 4 Contract Routes, HTTP Security Tests & Local Seed

- **Owner**: `Antigravity`
- **Branch**: `main`
- **Status**: `In Progress`
- **Locked Paths**: `apps/api/**`, `packages/db/prisma/seed.ts`, `package.json`, `.agents/tracks/phase2d_api_completion_tests_20261207/**`

## Requirements
1. Implement the final 4 routes from `docs/API_CONTRACT.md`:
   - `POST /api/v1/stores/:storeId/products/upload-url` (Cloudflare R2 SigV4 presigned PUT + local fallback, strict image MIME & <= 5 MB validation)
   - `GET /api/v1/stores/:storeId/customers` and `GET /api/v1/stores/:storeId/customers/:customerId`
   - `POST /api/v1/stores/:storeId/orders/:orderId/approve-cap` (Stage 1/2/3 over-limit order split payment or cancel)
   - `POST /api/v1/stores/:storeId/disputes/:disputeId/evidence` (Chargeback evidence upload)
2. Add Fastify HTTP integration tests (`apps/api/src/api.test.ts`) verifying health, plans, banks, auth gating, and Paystack webhook HMAC-SHA512 enforcement.
3. Add 1-command local dev seed script (`packages/db/prisma/seed.ts` + `bun run db:seed`).
