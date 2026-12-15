# Category rules (regulated goods)

## Problem
The Acceptable Use Policy now allows some regulated goods (live animals, alcohol and tobacco to adults, NAFDAC-regulated products, licensed financial services) only with proof. Today nothing in Venddly knows what category a product is in, what proof it needs, or stops the AI selling it without that proof. The founder wants rules for almost every category a Nigerian WhatsApp seller may list, with category-specific listing fields and dashboard views.

## Requirements
1. A researched category list for Nigerian WhatsApp commerce: for each category, the regulator and law, what is banned, what is allowed with proof, the documents needed (for example NAFDAC number, SON/MANCAP, licence, permit, vet certificate), age limits, and the listing fields that matter (for example size and colour for fashion, expiry date and batch for food and cosmetics).
2. Every product has a category. Regulated categories need the right proof before the AI can offer the product.
3. Merchants see what each category needs when they add a product, upload proof, and see its review status.
4. The AI will not offer or take orders for a product whose proof is missing, expired or rejected, and enforces age questions where needed.
5. An admin review queue for uploaded proof (later phase if no admin app yet).
6. Truthful copy only, no em dashes, no emojis.

## Acceptance
- Research doc reviewed by the founder, and the high-risk rows by the lawyer.
- Category and proof data in the shared contract, enforced by the API and the AI.
- Web: category picker, category fields and proof upload in the product form; status in Catalog.
