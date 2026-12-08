# Tasks

## Owner decisions (blocking further activation)

| # | Decision | Where it lands |
|---|---|---|
| ~~D1~~ | **Decided 2026-12-08:** existing prices stay. Master-spec sofa/kasur/karpet prices marked `rejected`; karpet stays per meter. | `src/data/catalog.ts` |
| ~~D2~~ | **Decided 2026-12-08:** Rp150.000 furniture minimum order stays active. | `src/config/rules.ts` |
| D3 | Which additional services can the team deliver today (general/deep cleaning, kos, apartemen, kamar mandi, dapur, pasca renovasi, kursi, kaca, gorden)? With how many workers and what equipment? | `status`/`operational` per service |
| D4 | Bundles: 4 of 5 were built on the now-rejected prices (Anak Kos, Keluarga Sehat, Furniture Lengkap, Pindahan Studio) and are hidden until recomposed with existing prices and a new package price. Subscriptions depend on general cleaning being operational (D3). | `src/data/packages.ts` |
| D5 | Verify Google review count/rating from the Business Profile (screenshot). | `verifiedClaims` in `src/config/site.ts` |
| D6 | Confirm operating hours (closing time, days off). | `site.openingHoursText` + schema |
| D7 | Satisfaction guarantee: offer it? On what written terms? | FAQ + terms |
| D8 | Drop or rework "Diskon 15% follow IG & review GMaps" (incentivised reviews violate Google policy). | — |
| D9 | Additional areas from spec §7 (Antapani, Buahbatu, Arcamanik, Cibiru, Ujungberung, Pasteur, Cileunyi, Bojongsoang, Dago): which are actually served? | `verified` in `src/config/areas.ts` |
| D10 | Custom domain (e.g. hegarclean.id?) — owned? Point to Vercel? | `NEXT_PUBLIC_SITE_URL` |
| D11 | Provide real photos (team, before/after) and testimonials with customer consent. | `src/data/testimonials.ts`, `assets/images/src` |
| D12 | Create a GA4 property and share the measurement ID; add Search Console verification token. | Vercel env vars |
| D13 | Approve Postgres (Neon free tier via Vercel Marketplace) for Phase 2. | ARCHITECTURE.md |
| D14 | Confirm Vercel plan (Hobby is non-commercial). | — |

## Phase 1 — done
- [x] Audit, docs (8 files)
- [x] Next.js 16 migration, static rendering, security headers
- [x] Catalog + approval gates, packages/subscriptions/B2B tiers (proposed)
- [x] Service pages ×4, catalog with search/filter, pricing page, area pages ×3, privacy, terms, 404
- [x] Estimate calculator with minimum-order progress, suggestions, booking reference, WhatsApp hand-off
- [x] Pricing, transport, surcharge, profitability, override engines
- [x] SEO metadata, sitemap, robots, redirects, JSON-LD
- [x] GA4 events, UTM capture, PII filter
- [x] 81 unit tests, Playwright e2e (mobile + desktop), GitHub Actions CI
- [x] Image optimisation (WebP), next/font self-hosted fonts, removed third-party scripts

## Phase 1 — follow-ups
- [ ] Owner visual review on the Vercel preview (mobile + desktop)
- [ ] Lighthouse on the preview URL (could not run locally — no browser in the dev sandbox)
- [ ] Set production env vars: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`
- [ ] After merge: submit sitemap in Search Console; check Rich Results Test on `/` and `/cuci-sofa`

## Phase 2 backlog
See IMPLEMENTATION_ROADMAP.md.
