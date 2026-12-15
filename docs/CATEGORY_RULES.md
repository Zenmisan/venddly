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

## 1a. Lawyer's second review (2026-12-15), applied

The lawyer confirmed or changed these rows. The AUP now groups categories as banned by law, allowed with proof, or not allowed by Venddly's choice.

- Tobacco: banned by law online, National Tobacco Control Act 2015 s15(4). Confirmed.
- Vapes and nicotine pouches: not clearly covered by the Act; banned as platform policy. Confirmed.
- Alcohol: **banned at launch as platform policy** until an age-check and liquor-licence review (Lagos Liquor Licensing Law). An AI age question alone is not enough.
- Medicines: **banned at launch as platform policy**. The PCN Electronic Pharmacy Regulations 2026 regulate e-pharmacy providers and aggregators, which may include Venddly itself.
- Small producers: no general NAFDAC exemption. Micro-scale registration is still registration. Fresh meals for immediate eating fall under NAFDAC Food Hygiene Regulations 2025.
- Phones: declaration plus IMEI is not enough. Needs proof of NCC type approval and device check.
- Naira notes: banned by law, CBN Act 2007 s21(4). Uniforms and insignia: banned (Criminal Code ss109 to 111, Police Act 2020 s101). SIM cards: banned as platform policy.
- Lawyer round 3 (partial): proof types split into NCC_SI_LICENCE (store), NCC_TYPE_APPROVAL (model), NCC_DEVICE_VERIFICATION (device); status APPROVED renamed VERIFIED_FOR_LISTING. Category classifications still need corrections (details to come).
- Our document checks must use reasonable care, use the issuing authority's checkers where available, and be recorded.

## 2. Findings that changed our first Acceptable Use Policy

These need the founder's decision, then the lawyer's check, before the AUP is updated:

1. **Tobacco cannot be sold online at all.** The National Tobacco Control Act 2015 bans selling or distributing tobacco products by mail, the internet or other online means, and bans single sticks and packs under 20. *Reported (several consistent secondary sources, including the Tobacco Control Laws database; section number to confirm).* Our AUP currently allows tobacco to adults. **Proposal: ban tobacco.**
2. **Vapes and nicotine pouches sit in a legal gap.** They are not clearly defined as tobacco products under the 2015 Act and an amendment bill is pending. *Reported.* **Proposal: ban for now.** It is the lower-risk choice, and payment partners commonly restrict these goods.
3. **Alcohol in sachets or bottles under 200 ml is banned by NAFDAC.** Enforcement was paused in December 2025, then NAFDAC said in January 2026 the ban stands. *Reported.* **Proposal: alcohol allowed to adults (`AGE` + `PROOF` of NAFDAC number), with sachets and under-200 ml packs as banned variants.** There is no clear national minimum drinking age in what we found; 18 is the age the founder chose and matches the AUP. *To verify.*
4. **Selling medicines online needs a Pharmacy Council (PCN) e-pharmacy licence.** The Electronic Pharmacy Regulations 2026 replaced the 2021 online pharmacy rules. Controlled medicines cannot be sold online at all; prescription-only medicines only against a prescription and in the prescribed quantity. *Reported (law-firm and news summaries of the 2026 regulations).* **Proposal: medicines are `PROOF` (PCN licence covering online sale, per store); controlled medicines banned; prescription-only medicines banned at launch** because Venddly cannot check prescriptions.
5. **Phones and other SIM devices must have NCC type approval** to be sold in Nigeria (Nigerian Communications Act 2003 s132, Type Approval Regulations 2024). Buyers can check with *315#. *Confirmed by the NCC's own pages.* **Proposal: phones `PROOF` per model is too heavy for small sellers; use `DECLARATION` plus a required IMEI field, and ban devices that fail the check.**
6. **Skin-lightening products with mercury, or hydroquinone above the NAFDAC limit (2%), are banned.** NAFDAC Cosmetic Products (Prohibition of Bleaching Agents) Regulations 2019. *Reported; one source says hydroquinone products are now treated as drugs, unconfirmed.* **Proposal: ban mercury and over-limit hydroquinone; any product with hydroquinone needs proof of its NAFDAC number.**

## 3. Category table

Fields listed are the ones the product form should ask for in that category, on top of name, price, photos, stock and description.

### 3.1 Fashion and personal items

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Clothing | STANDARD | | sizes, colours, material, fit (men, women, unisex, kids) | counterfeit brands; military, police or other uniforms of the armed forces and security services | Uniforms: To verify (Criminal Code and Armed Forces Act restrict use and sale) |
| Shoes and bags | STANDARD | | sizes, colours, material | counterfeit brands | |
| Jewellery and watches | STANDARD | | material (gold, silver, plated), size | counterfeit brands | |
| Hair, wigs and extensions | STANDARD | | length, texture, lace type, hair origin (human, synthetic), colour | | |
| Fabrics and tailoring | STANDARD | | fabric type, yards, colours; for tailoring: lead time | | |

### 3.2 Beauty and health

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Cosmetics and skincare (packaged) | PROOF (per product) | NAFDAC registration number | expiry date, batch, key ingredients, skin type | mercury; hydroquinone over 2%; products on NAFDAC recall or ban lists | Registration: Confirmed (NAFDAC lists cosmetics as regulated products). Bleaching limits: Reported |
| Handmade cosmetics (shea butter, black soap, oils) | PROOF (per product) | NAFDAC micro or small scale registration number | expiry date, batch, ingredients | as above | NAFDAC's micro scheme lists shea butter, soaps, oils and hair creams: Reported. Whether very small home sellers can be exempt: To verify |
| Perfumes | PROOF (per product) | NAFDAC registration number | size (ml), scent notes | counterfeit brands | To verify (whether resellers of imported perfumes must show NAFDAC numbers) |
| Beauty services (hair, nails, make-up, spa) | STANDARD | | duration, location (home service or salon), booking slots, cancellation terms | | |
| Medicines (over the counter) | PROOF (per store) | PCN licence that covers online sale (e-pharmacy), plus premises licence | expiry date, batch, NAFDAC number, dosage form | controlled medicines; prescription-only medicines (at launch) | Reported |
| Herbal medicines and supplements | PROOF (per product) | NAFDAC registration or listing number | expiry date, batch, NAFDAC number | any claim to cure or treat disease; products with no NAFDAC number | Registration: Confirmed (regulated product). Claim ban: Confirmed in our AUP |
| Medical devices and test kits | PROOF (per product) | NAFDAC registration number | expiry date (kits), batch | | Confirmed (medical devices are NAFDAC-regulated) |
| Health services (clinics, nursing, therapy) | PROOF (per store) | professional licence (for example MDCN, NMCN) | | | To verify |

### 3.3 Food and drink

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Cooked food, small chops, cakes (made to order) | DECLARATION | "Freshly made to order, not pre-packaged for resale" | prep time, portion, allergens, delivery areas, order cut-off | | To verify (state food-hygiene permits may apply; NAFDAC registration usually targets pre-packaged food) |
| Packaged food and drinks (non-alcoholic) | PROOF (per product) | NAFDAC registration number | expiry date, batch, storage, allergens, net weight | expired or recalled products | Confirmed (packaged food and packaged water are regulated products) |
| Raw foodstuff and fresh produce (rice, beans, garri, pepper, fruit) | STANDARD | | unit (mudu, paint bucket, bag, kg), origin | branded pre-packaged items without NAFDAC numbers (treat as Packaged food) | To verify |
| Meat, fish, poultry (raw or frozen) | DECLARATION | "Kept chilled or frozen, sourced from a licensed abattoir or supplier" | storage, cut, weight | | To verify (state abattoir and veterinary rules) |
| Alcoholic drinks | AGE + PROOF (per product) | NAFDAC registration number | volume (ml), ABV, expiry | sachets; bottles under 200 ml; home-brewed spirits | Sachet ban: Reported. Age 18: founder choice, To verify in law |
| Baby food and infant formula | PROOF (per product) | NAFDAC registration number | age range, expiry date, batch | promotions that break the infant-feeding marketing rules | Marketing rules: To verify |

### 3.4 Electronics and home

| Category | Level | Proof or check | Extra listing fields | Banned variants | Confidence |
| --- | --- | --- | --- | --- | --- |
| Phones, tablets and SIM devices | PROOF (store, model and device) | NCC Sales and Installation licence (store); NCC type approval (device model); NCC device verification for each IMEI (individual device) | IMEI, storage, RAM, condition (new, UK used, Nigerian used), warranty | devices that fail the NCC check; phones reported stolen | Confirmed (NCC) |
| SIM cards and phone numbers | BANNED | | | | Reported (SIMs may only be sold and registered by licensed operators and agents with NIN) |
| Electronics and appliances | STANDARD | | condition, warranty, wattage or voltage, brand, model | counterfeit or unsafe items | Imports need SONCAP (importer's duty): Reported |
| Chargers, cables, solar panels, batteries, inverters | DECLARATION | "Meets Nigerian standards (SON)" | wattage, capacity, warranty | | SON lists these as life-endangering products: Reported |
| Furniture, home and kitchen | STANDARD | | dimensions, material, colour, assembly | | |
| Toys and kids' items | DECLARATION | "Suitable for the stated age; no small parts for under-3s unless warned" | age range | | SONCAP covers toys: Reported |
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
| Pets (dogs, cats, birds, fish) | PROOF (per product) | vaccination or veterinary certificate | breed, age, vaccinations | protected or endangered species | To verify |
| Livestock and poultry (goats, rams, cows, chickens, fish farming) | DECLARATION | "Healthy, lawfully sourced; vet certificate available for movement between states where required" | breed, weight, age | | To verify |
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
| Naira notes and currency trading | BANNED | | | | To verify (CBN Act naira-abuse rules) |

### 3.8 Always banned

Firearms, ammunition and explosives (Firearms Act: dealing needs police registration; *Confirmed*). Tobacco (see 2.1). Vapes and nicotine pouches (see 2.2, proposal). Illegal drugs and controlled medicines. Prescription-only medicines (at launch). Wildlife and protected species. SIM cards. Human organs and remains. Sexual content and adult sexual products (*founder to confirm whether adult wellness products are allowed*). Counterfeit, stolen or unlawfully imported goods. Fake documents and exam services. Hazardous chemicals and fuel. Gambling without licence. Anything else in the Acceptable Use Policy.

## 4. Proof types (for the data model)

| Proof type | Issued by | Scope | Has expiry | Number format check |
| --- | --- | --- | --- | --- |
| `NAFDAC_REG` | NAFDAC | product | yes (registration is time-limited) | NAFDAC numbers look like `A1-1234` or `01-1234`; validate loosely, check by hand |
| `PCN_LICENCE` | Pharmacy Council of Nigeria | store | yes (annual) | free text |
| `NCC_SI_LICENCE` | NCC (Sales and Installation licence) | store | yes | free text |
| `NCC_TYPE_APPROVAL` | NCC | device model (product) | no | type-approval number or certificate |
| `NCC_DEVICE_VERIFICATION` | NCC device checker (*315# or online portal) | individual device (one per IMEI) | no | 15-digit IMEI plus checker result |
| `LASRERA_REG` | Lagos State Real Estate Regulatory Authority | store | yes | free text |
| `VET_CERT` | licensed veterinarian | product (animal) | yes | upload only |
| `VEHICLE_PAPERS` | Customs / state licensing office | product | no | upload only |
| `PROFESSIONAL_LICENCE` | professional body (MDCN, NMCN, NBA, ICAN) | store | yes | free text |
| `FINANCIAL_LICENCE` | SEC, CBN, NAICOM | store | yes | free text |
| `NMDPRA_LICENCE` | NMDPRA | store | yes | free text |
| `NCAA_PERMIT` | NCAA | store | yes | free text |
| `ISSUER_AUTHORISATION` | gift card issuer | store | yes | upload only |
| `OTHER` | any | either | optional | upload only |

Each proof record: type, number (if any), file, issued date, expiry date, status (`PENDING`, `VERIFIED_FOR_LISTING`, `REJECTED`, `EXPIRED`), reviewer note, reviewer and review date. `VERIFIED_FOR_LISTING` means Venddly checked the document for listing purposes only. It is never shown or described as a regulatory approval.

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
