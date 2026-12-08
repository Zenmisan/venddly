# Plan: Phase 3C - Home 7d Charts, Daily AI Briefing, Insights & pgvector Search

1. Update `packages/shared/src/dtos.ts` (`HomeResponse`, `InsightsResponse`, `ProductListResponse` metadata).
2. Create `packages/ai-engine/src/embeddings.ts` (512-dim embedding generator + pgvector SQL update/search helpers) and wire semantic search + keyword fallback into `packages/ai-engine/src/agent.ts`.
3. Create `packages/ai-engine/src/advisorAndInsights.ts` (store snapshot, `generateDailyBriefing`, `computeStoreInsights`, `askStoreAdvisor`, `askStoreInsights`, usage-unit deduction).
4. Add `EMBED_PRODUCT_QUEUE` in `apps/workers/src/queues.ts`, create `apps/workers/src/embedProductWorker.ts`, and wire daily morning briefing generation in `apps/workers/src/maintenanceWorkers.ts`.
5. Wire API routes:
   - `GET /stores/:storeId/home` (`salesLast7Days`, `funnel7d`, `todaySalesChangePct`)
   - `POST /stores/:storeId/advisor/ask`
   - `GET /stores/:storeId/insights` & `POST /stores/:storeId/insights/ask`
   - `GET /stores/:storeId/products` (`aiIndexedCount`, `productCount`) + enqueue `embedProductQueue` on create/update/bulk-import
6. Update `docs/API_CONTRACT.md`, run `bun run typecheck`, `bun run test`, and `bun --cwd apps/web test`, then mark track completed.
