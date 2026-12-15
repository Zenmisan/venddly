# Plan: category rules

Status: in progress (started 2026-12-15). R1 and R2 done; waiting on founder decisions in docs/CATEGORY_RULES.md section 2, and Antigravity on A1.

## Split so both agents can work at once

**Claude (research + web)**
- [x] R1. Research doc `docs/CATEGORY_RULES.md`: categories, regulators, banned / allowed-with-proof, documents, age limits, listing fields, sources cited.
- [x] R2. (api_requests #40, draft at categories.draft.ts) Turn R1 into a machine-readable draft (category ids, required proof types, fields) and hand it to Antigravity as the contract proposal in api_requests.md.
- [x] W1. (2026-12-15: `features/catalog/CategorySection.tsx`, `categoryModel.ts` + tests, `api/proofs.ts`, sample data in mockCatalog.ts; proofs upload after the product saves) Product form: category picker, category-specific fields, proof upload, status chips (mock first, live when the API lands).
- [x] W2. (2026-12-15: "Needs attention" filter and badges in CatalogPage; expiry warnings come from the A2 sweep notifications) Catalog: filter by category, "needs proof" and "rejected" states; merchant notice when proof expires.

**Antigravity (shared contract + API + AI)**
- [x] A1. Shared: Category enum/table, ProductCategory, ProofDocument (type, file, number, expiry, status), DTOs and schemas, from R2.
- [x] A2. API: CRUD for proof uploads (R2 storage), product category field, review status changes, expiry sweep.
- [x] A3. AI: skip products without valid proof; age question for age-restricted categories; log it.
- [x] A4. Admin review endpoint (and later UI).

## Order
R1 -> R2 -> (A1 in parallel with W1 on mock data) -> A2/A3 with W2 -> A4.

## Verify
- R1: founder sign-off; lawyer sign-off on banned and licensed rows.
- Web: `bun test`, `bunx tsc -b --noEmit`, screenshots at 1440 and 390.
- API/AI: Antigravity's tests; a live check that a product without proof is not offered.

## Verify (2026-12-15)
- web: `bunx tsc -b --noEmit` clean, `bun test` 179 pass, sample-data browser check of the product form (proof in review) and Catalog badges at 1291 px.
- Open: admin review UI, founder decision on adult products, grace period for uncategorised products, lawyer review of docs/CATEGORY_RULES.md.

## Follow-ups (2026-12-15)
- [x] Seller responsibility: Terms 4 (seller alone responsible, proof check is not a guarantee), buyer notice "Who you are buying from", AUP adult products line; proof categories now need the seller's confirmation tick (statementFor in categoryModel).
- [x] Admin area: `/admin` layout + Proof review (approve, reject with note) on `api/admin.ts`, sample routes in mockCatalog. Browser-checked in sample mode.
- [ ] Sexual health category, grace period (proposed 30 days), expiry on approval: api_requests #41.
- [ ] Other admin screens: `admin_screens.md`, api_requests #42.
