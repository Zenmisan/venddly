# Spec: Phase 3C - Home 7d Charts, Daily AI Briefing, Insights & pgvector Search (#24 & #25)

- **Owner**: Antigravity
- **Branch**: `main`
- **Locked Paths**: `packages/shared/**`, `packages/ai-engine/**`, `apps/workers/**`, `apps/api/**`, `docs/API_CONTRACT.md`, `.agents/tracks/phase3c_advisor_insights_search_20261208/**`

## Requirements
1. **#24 Home Chart Row**: Extend `HomeResponse` with `salesLast7Days` (7 daily paid-order buckets in store timezone, oldest first), `funnel7d` (`{ conversations, carts, checkouts, paid }`), and `todaySalesChangePct` (`number | null`).
2. **#25a Daily AI Briefing & Advisor Ask**:
   - Daily morning job per live store writing real `AdvisorBriefing` rows (never inventing numbers).
   - `POST /api/v1/stores/:storeId/advisor/ask` `{ question, history? }` -> `{ answer }` answering strictly from store data and consuming 1 AI credit / allowance unit (founder approved).
3. **#25b Insights (7d / 30d)**:
   - `GET /api/v1/stores/:storeId/insights?period=7d|30d` returning `InsightsResponse` (`metrics`, `signals`, `recommendations`, `topProducts`, `bestDay`, `narrative`).
   - `POST /api/v1/stores/:storeId/insights/ask` `{ period, question }` -> `{ answer }` consuming 1 AI credit / allowance unit.
4. **#25c Smarter Product Search (`pgvector`)**:
   - 512-dim OpenAI `text-embedding-3-small` embeddings written by BullMQ `embedProductWorker` on product create/update/bulk-import.
   - `VenddlySalesAgent.searchCatalog` runs cosine similarity (`<=>`) against `products.embedding` first, falling back cleanly to keyword search (no hard 80% block, founder approved).
   - Expose `aiIndexedCount` and `productCount` on `GET /api/v1/stores/:storeId/products`.
