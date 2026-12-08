# Spec: VendorMind replica (rebranded Venddly). Revised 2026-12-08

## Founder direction (2026-12-08, replaces the "interpretation" plan)
"Drop everything... copy VendorMind .tsx files or make a replica of everything but rebranded as Venddly, with the Venddly logo where VendorMind's is. Any screen VendorMind doesn't have, design it as if designing for VendorMind." The founder disliked the interpreted design (phase 1) and the current Venddly landing ("a presentation, not a marketing site; you can't get information out of it").

## Rules
- **Copy, don't interpret.** VendorMind's `dashboard/src/index.css`, components and page markup are the source. Same palette (#0A0A0F, brand #6366F1, amber #F59E0B), same fonts (Plus Jakarta Sans, Inter, JetBrains Mono), same classes, spacing, gradients, glows, 3D phone, Lenis, framer-motion.
- **Rebrand:** "VendorMind" -> "Venddly", VendorMind logo -> Venddly logo, AI name stays the store's AI (Zinc is the default demo name).
- **Venddly substance stays:** every Venddly screen, flow, edge state, API call, role check, Paystack payments, plans and credits. Wire VendorMind's markup to Venddly's hooks and data.
- **Screens VendorMind lacks:** build them with VendorMind's classes and patterns.
- **Truthful content:** VendorMind's section structure is kept, but facts are Venddly's (Paystack, real plan prices from `/billing/plans`, personal-chat protection). Numbers that cannot be backed are replaced by true facts; flag any the founder must supply.
- **Kept from earlier decisions:** dark default with a light-mode switch (VendorMind's palette + a light variant); Paystack only (no BMONI); phones use VendorMind styling with Venddly's bottom tabs.
- VendorMind repo is not modified. `packages/shared` not modified.

## Acceptance
- Side-by-side screenshots: each ported Venddly screen matches its VendorMind counterpart at 1440 px.
- Every Venddly route renders in the VendorMind style at 390 and 1440 px, dark and light.
- Typecheck, tests, build pass.
