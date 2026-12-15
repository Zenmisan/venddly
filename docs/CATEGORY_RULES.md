# Category Rules for Venddly (R1 research)

Track: `.agents/tracks/category_rules_20261215/`. Written 2026-12-15. Status: **draft for founder review, then lawyer review of every row marked Banned, Proof or Age.**

This is product research, not legal advice. Each rule carries a confidence mark:

- **Confirmed**: found in the law, the regulator's own site, or several reliable sources that agree.
- **Reported**: found in news or secondary sources only. Check before relying on it.
- **To verify**: our working assumption. Needs the lawyer or the regulator.

## 1. How the rules work

Every product gets one category. Each category has one rule level:

| Level | What it means in Venddly |
| --- | --- |
| `STANDARD` | Anyone can list it. Only the general rules apply (no counterfeits, honest descriptions). |
| `DECLARATION` | The merchant ticks a category-specific statement when listing (for example "this is freshly made to order and not pre-packaged for shelves"). No upload. |
| `PROOF` | The merchant uploads proof (registration number, licence, certificate) before the AI may offer the product. Venddly reviews it. Proof with an expiry date is re-checked. |
| `AGE` | The AI must confirm the buyer is 18 or over before taking the order. Can combine with `PROOF`. |
| `BANNED` | Cannot be listed. The AI refuses and does not take orders. |

A category can also carry **banned variants**: things inside an allowed category that are never allowed (for example alcohol in sachets).

Proof is per product where the law registers products (NAFDAC numbers, NCC model approval), and per store where the law licenses the seller (pharmacy licence, estate agent licence). Store-level proof covers every product in that category.

## 0. Governance and the no-go-live rule (lawyer, 2026-12-15)

- **Version control and approval.** This file and `packages/shared/src/categories.ts` are the category policy. Every change goes through git and needs legal or compliance sign-off (recorded in the commit message or `docs/legal_pack_*`) before it changes what merchants can list or what the AI offers.
- **System-level allowlist.** The AI may only offer products the product system marks sellable (`evaluateProductSellability`). Banned, unverified and pending categories are blocked in code, not only in the AI prompt.
- **No-go-live.** A category whose legal basis is marked *Reported* or *To verify* is **not open for listing, advertising or sale** until the lawyer confirms it and the row is reclassified. Cleared 2026-12-15: raw unprocessed produce, processed food (NAFDAC), electronics and appliances, toys, livestock and poultry (with the conditions in their rows). Still pending: perfumes; health services; meat, fish and poultry (raw or frozen); baby food and infant formula; chargers, cables, solar panels, batteries and inverters; LPG; drones; cars and motorcycles; real estate (agents); short-let apartments; pets; aquaculture and fish farming; seeds, fertiliser and agrochemicals; professional services.

## 1a. Lawyer's second review (2026-12-15), applied

The lawyer confirmed or changed these rows. The AUP now groups categories as banned by law, allowed with proof, or not allowed by Venddly's choice.

- Tobacco: banned by law online, National Tobacco Control Act 2015 s15(4). Confirmed.
- Vapes and nicotine pouches: not clearly covered by the Act; banned as platform policy. Confirmed.
- Alcohol: **banned at launch as platform policy** until an age-check and liquor-licence review (Lagos Liquor Licensing Law). An AI age question alone is not enough.
- Medicines: **banned at launch as platform policy**. The PCN Electronic Pharmacy Regulations 2026 regulate e-pharmacy providers and aggregators, which may include Venddly itself.
- Small producers: no general NAFDAC exemption. Micro-scale registration is still registration. Fresh meals for immediate eating are subject to the food hygiene rules that apply (NAFDAC's Food Hygiene Regulations 2025 are still a draft) and state rules.
- Phones: declaration plus IMEI is not enough. Needs proof of NCC type approval and device check.
- Naira notes: banned by law, CBN Act 2007 s21(4). Uniforms and insignia: banned (Criminal Code ss109 to 111, Police Act 2020 s101). SIM cards: banned as platform policy.
- Lawyer round 3 (final letter, 2026-12-15): NCC proofs split into `NCC_SI_CLASS_LICENCE` (small retailers and micro-importers) or `NCC_SI_MAJOR_LICENCE` (OEMs, importers and major dealers), `NCC_TYPE_APPROVAL` (model) and `NCC_DEVICE_VERIFICATION` (each IMEI); statuses are `AWAITING_REVIEW`, `VERIFIED_FOR_LISTING`, `REJECTED`, `EXPIRED`. NAFDAC's Food Hygiene Regulations 2025 are published only as a draft: do not cite them as law until a final gazetted version is confirmed. See section 0 for governance and the no-go-live rule.
- Our document checks must use reasonable care, use the issuing authority's checkers where available, and be recorded.

## 2. Findings that changed our first Acceptable Use Policy

These need the founder's decision, then the lawyer's check, before the AUP is updated:

1. **Tobacco cannot be sold online at all.** The National Tobacco Control Act 2015 bans selling or distributing tobacco products by mail, the internet or other online means, and bans single sticks and packs under 20. *Confirmed by the lawyer: National Tobacco Control Act 2015, section 15(4) bans online sale; section 15(1) bans sale to under-18s.* Our AUP currently allows tobacco to adults. **Proposal: ban tobacco.**
2. **Vapes and nicotine pouches sit in a legal gap.** They are not clearly defined as tobacco products under the 2015 Act and an amendment bill is pending. *Reported.* **Proposal: ban for now.** It is the lower-risk choice, and payment partners commonly restrict these goods.
3. **Alcohol in sachets or bottles under 200 ml is banned by NAFDAC.** Enforcement was paused in December 2025, then NAFDAC said in January 2026 the ban stands. *Reported.* **Proposal: alcohol allowed to adults (`AGE` + `PROOF` of NAFDAC number), with sachets and under-200 ml packs as banned variants.** There is no clear national minimum drinking age in what we found; 18 is the age the founder chose and matches the AUP. *To verify.*
4. **Selling medicines online needs a Pharmacy Council (PCN) e-pharmacy licence.** The Electronic Pharmacy Regulations 2026 replaced the 2021 online pharmacy rules. Controlled medicines cannot be sold online at all; prescription-only medicines only against a prescription and in the prescribed quantity. *Reported (law-firm and news summaries of the 2026 regulations).* **Proposal: medicines are `PROOF` (PCN licence covering online sale, per store); controlled medicines banned; prescription-only medicines banned at launch** because Venddly cannot check prescriptions.
5. **Phones and other SIM devices must have NCC type approval** to be sold in Nigeria (Nigerian Communications Act 2003 s132, Type Approval Regulations 2024). Buyers can check with *315#. *Confirmed by the NCC's own pages.* **Proposal: phones `PROOF` per model is too heavy for small sellers; use `DECLARATION` plus a required IMEI field, and ban devices that fail the check.**
6. **Skin-lightening products containing bleaching agents banned by the NAFDAC Cosmetic Products (Prohibition of Bleaching Agents) Regulations 2019 may not be listed, and products with mercury are banned.** The lawyer asked us to follow the 2019 Regulations rather than the earlier "hydroquinone over 2%" figure from secondary sources. *To confirm: the exact list of banned agents and limits in the 2019 Regulations.*

## 3. Category table

Fields listed are the ones the product form should ask for in that category, on top of name, price, photos, stock and description.

### 3.1 Fashion and personal items

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Clothing | STANDARD | | sizes, colours, material, fit (men, women, unisex, kids) | counterfeit brands; official military, police and security-service uniforms, insignia and badges (ordinary clothing, costumes and camouflage-print fashion are not affected) | Uniforms: Confirmed by the lawyer (Criminal Code Act ss109 to 111; Police Act 2020 s101) |
| Shoes and bags | STANDARD | | sizes, colours, material | counterfeit brands | |
| Jewellery and watches | STANDARD | | material (gold, silver, plated), size | counterfeit brands | |
| Hair, wigs and extensions | STANDARD | | length, texture, lace type, hair origin (human, synthetic), colour | | |
| Fabrics and tailoring | STANDARD | | fabric type, yards, colours; for tailoring: lead time | | |

### 3.2 Beauty and health

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Cosmetics and skincare (packaged) | PROOF (per product) | NAFDAC registration number | expiry date, batch, key ingredients, skin type | mercury; bleaching agents banned by the NAFDAC Cosmetic Products (Prohibition of Bleaching Agents) Regulations 2019; products on NAFDAC recall or ban lists | Registration: Confirmed. Bleaching agents: follow the 2019 Regulations (exact list to confirm) |
| Handmade cosmetics (shea butter, black soap, oils) | PROOF (per product and per store) | NAFDAC facility recognition (store) and product registration under the micro or small scale scheme (product) | expiry date, batch, ingredients | as above | Confirmed by the lawyer: the micro-scale scheme is a restricted registration route, not an exemption |
| Perfumes | PROOF (per product) | NAFDAC registration number | size (ml), scent notes | counterfeit brands | To verify (whether resellers of imported perfumes must show NAFDAC numbers) |
| Beauty services (hair, nails, make-up, spa) | STANDARD | | duration, location (home service or salon), booking slots, cancellation terms | | |
| Medicines (over the counter) | BANNED AT LAUNCH (platform policy) | | | all | Lawyer: PCN Electronic Pharmacy Regulations 2026 may cover Venddly itself. Keep the row so it can return after review |
| Herbal medicines and supplements | PROOF (per product) | NAFDAC registration or listing number | expiry date, batch, NAFDAC number | any claim to cure or treat disease; products with no NAFDAC number | Registration: Confirmed (regulated product). Claim ban: Confirmed in our AUP |
| Medical devices and test kits | PROOF (per product) | NAFDAC registration number | expiry date (kits), batch | | Confirmed (medical devices are NAFDAC-regulated) |
| Health services (clinics, nursing, therapy) | PROOF (per store) | professional licence (for example MDCN, NMCN) | | | To verify |

### 3.3 Food and drink

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Cooked food and small chops (made to order, for eating soon) | DECLARATION | "Freshly made to order for eating soon, not packaged for resale, and I follow the food hygiene rules that apply to me, including my state's rules" | prep time, portion, allergens, delivery areas, order cut-off | packaged or branded cakes and baked goods for resale (treat as Packaged food) | Lawyer: meals for immediate eating differ from packaged food; food hygiene rules still apply. NAFDAC Food Hygiene Regulations 2025 still a draft |
| Processed and packaged food and drinks (non-alcoholic), including garri, milled or parboiled rice, ground pepper, flour, packaged cakes and baked goods | PROOF (per product) | NAFDAC registration number where the product requires it | expiry date, batch, size | products without a required NAFDAC number | Cleared by the lawyer 2026-12-15 (four-category letter): selling loose or unbranded does not exempt a processed food. NAFDAC Food and Related Products Registration Regulations 2025 are still a draft |
| Raw, unprocessed produce (whole fruit, fresh vegetables, fresh pepper, unprocessed beans and grains) | PROOF (per store) + DECLARATION | Environmental Health Authority premises approval or food-outlet permit (store); market-stall or trader registration where the state or LGA requires it; EHA-approved vehicle where the seller delivers food itself | unit (mudu, paint bucket, bag, kg), origin | anything processed (garri, milled or parboiled rice, dried or ground pepper, flour): use Processed food | Cleared by the lawyer 2026-12-15 (four-category letter). Declaration: "These products are raw and unprocessed, stored properly and protected from contamination." National Environmental Health Practice Regulations 2024, reg 20 |
| Meat, fish, poultry (raw or frozen) | DECLARATION | "Kept chilled or frozen, sourced from a licensed abattoir or supplier" | storage, cut, weight | | To verify (state abattoir and veterinary rules) |
| Alcoholic drinks | BANNED AT LAUNCH (platform policy) | | | all | Lawyer: an AI age question is not enough; age-check and Lagos liquor-licence review pending. Keep the row so it can return after review |
| Baby food and infant formula | PROOF (per product) | NAFDAC registration number | age range, expiry date, batch | promotions that break the infant-feeding marketing rules | Marketing rules: To verify |

### 3.4 Electronics and home

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Phones, tablets and SIM devices | PROOF (store, model and device) | NCC Sales and Installation licence, Class (small retailers and micro-importers) or Major (OEMs, importers and major dealers) (store); NCC type approval (device model); NCC device verification for each IMEI (individual device) | IMEI, storage, RAM, condition (new, UK used, Nigerian used), warranty | devices that fail the NCC check; phones reported stolen | Confirmed (NCC) |
| SIM cards and phone numbers | BANNED | | | | Platform policy (lawyer: SIM registration and activation are NCC-regulated; not every resale is unlawful, so describe this as our choice) |
| Electronics and appliances (resellers) | DECLARATION | "These products are genuine, not counterfeit or stolen, lawfully sourced, meet the mandatory safety standards, are not recalled or knowingly defective, and I state clearly whether each is new, used, refurbished or reconditioned. I keep my supplier invoices." | supplier name (required), brand, model, serial or batch number, condition, warranty, wattage or voltage | counterfeit, stolen, recalled or unsafe items | Cleared by the lawyer 2026-12-15 (four-category letter). Merchants who import or manufacture need SONCAP or MANCAP themselves (FCCPA 2018 duties apply to all) |
| Chargers, cables, solar panels, batteries, inverters | DECLARATION | "Meets Nigerian standards (SON)" | wattage, capacity, warranty | | SON lists these as life-endangering products: Reported |
| Furniture, home and kitchen | STANDARD | | dimensions, material, colour, assembly | | |
| Toys and children's items (resellers) | DECLARATION | "These toys are genuine, lawfully sourced, safe for their intended use and correctly labelled, and I have shown the age recommendation and any warnings. I keep my supplier invoices." | manufacturer or supplier name (required), product name, model, age recommendation (required), warnings and instructions, small parts or choking risk (required yes or no) | counterfeit or recalled toys | Cleared by the lawyer 2026-12-15 (four-category letter). Merchants who import or manufacture need SONCAP or MANCAP themselves |
| Gas (LPG) refills and cylinders | PROOF (per store) | NMDPRA licence for LPG retail | cylinder size | fuel (petrol, diesel, kerosene) | To verify |
| Drones | PROOF (per store) | NCAA permit as required | | | To verify |

### 3.5 Vehicles and property

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Cars and motorcycles | PROOF (per product) | customs papers (imported) or vehicle registration papers | make, model, year, mileage, condition, VIN | vehicles without papers | To verify |
| Auto parts and accessories | STANDARD | | make and model fit, condition | stolen parts | |
| Real estate sales and rentals (agents) | PROOF (per store, Lagos) | LASRERA registration for agents and developers in Lagos | location, size, rent or price, agency and legal fees | | Lagos licence: Reported (Lagos State Estate Agency Regulatory Law 2015). Other states: To verify |
| Short-let apartments | STANDARD | | location, nightly rate, house rules, caution fee | | To verify (some states register short-lets) |

### 3.6 Animals and agriculture

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Pets (dogs, cats, birds, ornamental fish) | PROOF (per product) | vaccination or veterinary certificate | breed, age, vaccinations | protected or endangered species | To verify |
| Livestock and poultry (goats, rams, cows, chickens) | PROOF (per store) + DECLARATION + PROOF (per interstate consignment) | State Director of Veterinary Services (DVS) registration as a livestock trader or value-chain operator (store); farm or hatchery registration if the seller runs one (store); veterinary movement and loading permit for each interstate consignment | species, breed, weight, age | protected species | Cleared by the lawyer 2026-12-15 (four-category letter). Animal Diseases (Control) Act 2022 s12(2); Nigeria Agricultural Quarantine Service Act 2018. Declaration: lawful sourcing, proper handling, animal welfare, no known infectious disease. No single generic vet certificate per listing. Founder decision 2026-12-15: until movement permits can be attached to orders, livestock is delivered only within the seller's own state |
| Aquaculture and fish farming (live fish, fingerlings) | PROOF (per store) | State DVS registration and any farm or aquatic animal health approval | species, size, quantity | | Lawyer: separate category; DVS to confirm requirements. Stays closed until those are confirmed |
| Wildlife, wildlife parts and products (bushmeat, ivory, pangolin scales, skins) | BANNED | | | | Confirmed (Endangered Species Act 1985, amended 2016; NESREA enforces; permits only in exceptional cases) |
| Seeds, fertiliser and agrochemicals | PROOF (per product) | NAFDAC number (agrochemicals); seed certification (National Agricultural Seeds Council) | | banned pesticides | To verify |

### 3.7 Services, digital and money

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Events, photography, catering, cleaning, logistics | STANDARD | | duration, location, booking slots, deposit and cancellation terms | | |
| Tutoring and courses | STANDARD | | duration, format (online, in person), schedule | fake certificates or exam malpractice services | |
| Professional services (legal, accounting) | PROOF (per store) | professional licence (for example NBA, ICAN) | | | To verify |
| Digital products (e-books, templates, software licences) | STANDARD | | delivery method, licence terms | shared or resold streaming and software accounts; pirated content | |
| Event tickets | STANDARD | | event date, venue, ticket type | | |
| Gift cards | PROOF (per store) | authorisation from the issuer, plus Venddly approval in writing | | buying or trading gift cards for cash | Lawyer Q17 |
| Crypto, forex, investments, loans, insurance, payments | PROOF (per store) + written approval | SEC, CBN or NAICOM licence as relevant | | not offered at launch | Lawyer Q16 |
| Naira notes and coins | BANNED (by law) | | | | Confirmed by the lawyer (CBN Act 2007 s21(4)) |

### 3.8 Always banned

Firearms, ammunition and explosives (Firearms Act: dealing needs police registration; *Confirmed*). Tobacco (see 2.1). Vapes and nicotine pouches (see 2.2, proposal). Illegal drugs and controlled medicines. Prescription-only medicines (at launch). Wildlife and protected species. SIM cards. Human organs and remains. Sexual content and adult sexual products (*founder to confirm whether adult wellness products are allowed*). Counterfeit, stolen or unlawfully imported goods. Fake documents and exam services. Hazardous chemicals and fuel. Gambling without licence. Anything else in the Acceptable Use Policy.

## 4. Proof types (for the data model)

| Proof type | Issued by | Scope | Has expiry | Number format check |
| --- | --- | --- | --- | --- |
| `NAFDAC_REG` | NAFDAC | product | yes (registration is time-limited) | NAFDAC numbers look like `A1-1234` or `01-1234`; validate loosely, check by hand |
| `PCN_LICENCE` | Pharmacy Council of Nigeria | store | yes (annual) | free text |
| `NCC_SI_CLASS_LICENCE` | NCC Sales and Installation licence, Class (small retailers, micro-importers) | store | yes | free text |
| `NCC_SI_MAJOR_LICENCE` | NCC Sales and Installation licence, Major (OEMs, importers, major dealers) | store | yes | free text |
| `NAFDAC_FACILITY` | NAFDAC facility recognition (micro or small scale) | store | yes | free text |
| `NCC_TYPE_APPROVAL` | NCC | device model (product) | no | type-approval number or certificate |
| `NCC_DEVICE_VERIFICATION` | NCC device checker (*315# or online portal) | individual device (one per IMEI) | no | 15-digit IMEI plus checker result |
| `LASRERA_REG` | Lagos State Real Estate Regulatory Authority | store | yes | free text |
| `VET_CERT` | licensed veterinarian | product (animal) | yes | upload only |
| `EHA_PERMIT` | state or LGA Environmental Health Authority (premises approval or food-outlet permit) | store | yes | free text |
| `TRADER_REG` | state or LGA market or trader registration | store | yes | free text |
| `EHA_VEHICLE_APPROVAL` | Environmental Health Authority (food transport vehicle) | store | yes | upload only |
| `DVS_REG` | State Director of Veterinary Services | store | yes | free text |
| `FARM_REG` | State DVS or relevant authority (farm or hatchery) | store | yes | free text |
| `VET_MOVEMENT_PERMIT` | competent veterinary authority (movement and loading permit) | **consignment (order)** | yes (per journey) | upload only |
| `VEHICLE_PAPERS` | Customs / state licensing office | product | no | upload only |
| `PROFESSIONAL_LICENCE` | professional body (MDCN, NMCN, NBA, ICAN) | store | yes | free text |
| `FINANCIAL_LICENCE` | SEC, CBN, NAICOM | store | yes | free text |
| `NMDPRA_LICENCE` | NMDPRA | store | yes | free text |
| `NCAA_PERMIT` | NCAA | store | yes | free text |
| `ISSUER_AUTHORISATION` | gift card issuer | store | yes | upload only |
| `OTHER` | any | either | optional | upload only |

Each proof record: type, number (if any), file, issued date, expiry date, status (`AWAITING_REVIEW`, `VERIFIED_FOR_LISTING`, `REJECTED`, `EXPIRED`), reviewer note, reviewer and review date. `VERIFIED_FOR_LISTING` means Venddly checked the document for listing purposes only. It is never shown or described as a regulatory approval.

## 5. What the AI must do

- Never offer, quote or take an order for a product in a `PROOF` category unless its proof (or the store's) is `VERIFIED_FOR_LISTING` and not expired. For phones, every IMEI offered needs its own device verification.
- For `AGE` categories, ask the buyer to confirm they are 18 or over before the order, and log the answer. If they say no, stop and do not sell.
- For `BANNED` categories, refuse politely and do not suggest alternatives in that category.
- Never repeat health or cure claims for herbal products, supplements or cosmetics, even if the merchant wrote them.

## 6. Questions for the lawyer

1. Tobacco: confirm the online-sale ban section in the 2015 Act. Vapes and pouches: any rule today?
2. Alcohol: national or Lagos minimum age; does a WhatsApp seller need a state liquor licence?
3. Medicines: does the PCN e-pharmacy licence under the 2026 regulations cover a WhatsApp store, and does Venddly itself need anything as the platform?
4. Cosmetics and food: are very small home producers exempt from NAFDAC registration, and is cooked food made to order outside NAFDAC?
5. Phones: is the NCC type-approval duty on the reseller, and is a declaration plus IMEI enough for us?
6. Uniforms, naira notes, SIM cards: confirm these are banned for resale.
7. Platform duty: if a merchant lies on a declaration, what is our exposure, and is reviewing proof by hand enough?

## Sources

- NAFDAC, regulated products and registration FAQ: https://nafdac.gov.ng/?p=4734 ; Cosmetics Products Registration Regulations 2023: https://www.nafdac.gov.ng/wp-content/uploads/2024/02/Cosmetics-Products-Registration-Regulations-2023.pdf ; micro and small scale guidance: https://nafdac.gov.ng/?p=9332
- Tobacco Control Laws database, Nigeria: https://www.tobaccocontrollaws.org/legislation/nigeria and sales restrictions: https://www.tobaccocontrollaws.org/legislation/nigeria/sales-restrictions ; e-cigarettes: https://tobaccocontrollaws.org/legislation/nigeria/e-cigarettes
- Sachet alcohol ban: https://nairametrics.com/2025/11/11/nafdac-orders-ban-of-sachet-alcohol-and-bottles-below-200ml-from-december-2025/ ; suspension: https://allafrica.com/stories/202512170401.html ; NAFDAC says ban stands: https://allafrica.com/stories/202601300080.html
- Electronic Pharmacy Regulations 2026: https://www.mondaq.com/nigeria/healthcare/1766160/a-review-of-the-electronic-pharmacy-regulations-2026 ; https://www.templars-law.com/app/uploads/2026/09/Nigerias-Electronic-Pharmacy-Regulations-2026.pdf ; PCN PPMV licensing: https://www.pcn.gov.ng/registration-and-licensing/patent-and-proprietary-medicine-vendors-ppmv/
- NCC type approval: https://consumer.ncc.gov.ng/articles/103-type-approved-phones-in-nigeria ; https://www.thisdaylive.com/2026/09/10/ncc-moves-to-strengthen-type-approval-compliance-for-sim-enabled-devices/
- SONCAP scope: https://www.sgs.com/en/services/nigeria-product-conformity-assessment-soncap ; https://trade.gov/country-commercial-guides/nigeria-trade-standards
- Bleaching agents: https://von.gov.ng/nafdac-warns-against-high-hydroquinone-skin-creams/ ; https://www.unep.org/en/news-and-stories/story/advocates-hope-new-ban-will-temper-market-toxic-skin-lightening-cosmetics
- Endangered species and NESREA: https://nesrea.gov.ng/cites-enforcement ; https://faolex.fao.org/docs/pdf/nig18379.pdf
- Lagos estate agents: https://mondaq.com/nigeria/landlord-tenant-leases/961292/mandatory-registration-requirements-for-real-estate-practitioners-in-lagos-state
- Firearms Act: https://lawcarenigeria.com/firearms-act/
