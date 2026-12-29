# Tasks

## Owner decisions (blocking further activation)

| # | Decision | Where it lands |
|---|---|---|
| ~~D1~~ | **Decided 2026-12-08:** existing prices stay. Master-spec sofa/kasur/karpet prices marked `rejected`; karpet stays per meter (**karpet superseded 2026-12-29**, see D16). | `src/data/catalog.ts` |
| ~~D2~~ | **Decided 2026-12-08:** Rp150.000 furniture minimum order stays active. | `src/config/rules.ts` |
| ~~D3~~ | **Decided 2026-12-08:** Cuci Kursi first (kursi makan Rp40.000, kantor Rp50.000); later the same day the owner opened all cleaning services (team and equipment ready) with the master-spec prices, plus the 6 monthly subscriptions. Headboard and corporate volume prices stay proposed (corporate goes through quotations). | `src/data/catalog.ts`, `src/data/packages.ts` |
| ~~D4~~ | **Decided 2026-12-08:** fixed bundles replaced by a combo discount: 2+ kinds of items (sofa, kasur, karpet, kursi) in one visit → 10% off; bantal/guling do not count as a kind. Capped so the order stays at the minimum order and keeps free transport it already had. The 5 old bundles stay hidden. | `comboDiscountRule` in `src/config/rules.ts` |
| D5 | Verify Google review count/rating from the Business Profile (screenshot). | `verifiedClaims` in `src/config/site.ts` |
| D6 | Confirm operating hours (closing time, days off). | `site.openingHoursText` + schema |
| D7 | Satisfaction guarantee: offer it? On what written terms? | FAQ + terms |
| ~~D8~~ | **Done:** the review-for-discount offer was never carried over; the 2026-12-08 price list confirms it stays removed. | — |
| ~~D9~~ | **Decided 2026-12-09:** all of Kota Bandung (incl. Antapani, Buahbatu, Arcamanik, Cibiru, Ujungberung, Pasteur, Dago) and Kabupaten Bandung (Cileunyi, Bojongsoang, Dayeuhkolot, Baleendah) are served; Kabupaten Bandung gets a landing page. | `src/config/areas.ts` |
| ~~D10~~ | **Done 2026-12-08:** hegarclean.site (PR #8). | `src/config/site.ts` |
| D11 | Provide real photos (team, before/after) and testimonials with customer consent. | `src/data/testimonials.ts`, `assets/images/src` |
| ~~D12~~ | **Done 2026-12-09:** GA4 `G-B5RZX24WWY` (PR #9), key events + custom dimensions; Search Console Domain property verified by DNS TXT; Bing imported. | `src/config/env.ts` |
| D13 | Approve Postgres (Neon free tier via Vercel Marketplace) for Phase 2. | ARCHITECTURE.md |
| D14 | Confirm Vercel plan (Hobby is non-commercial). | — |
| ~~D16~~ | **Decided 2026-12-29:** carpet tariff 2027: Rp32.000/m² per side, two sides by default (Rp64.000/m²). Replaces Rp30.000/meter for new bookings. | `src/config/carpet-pricing.ts` |
| ~~D15~~ | **Decided 2026-12-09:** 50% down payment of the order total confirms a booking; the rest is paid after the work. Payment methods are explained by the admin on WhatsApp. | `paymentPolicy` in `src/config/rules.ts` |

## Phase 3 — step 1 (admin dashboard), PR open
- [x] Supabase Auth sign-in (email + password), staff_members with roles owner/admin/staff, linked auth user id
- [x] Bookings: list (status chips, search incl. phone as typed, visit-date range, pagination), detail, status workflow with schedule, reasons, concurrent-edit guard, WhatsApp to customer
- [x] Leads: list, detail, stage changes with history
- [x] Staff management (owner): add, role, deactivate; last active owner protected
- [x] Audit log for every change; /admin noindex + robots disallow
- [x] Owner: run migration, disable sign-up, set 2 env vars, create first owner (docs/ADMIN_SETUP.md) — done 2026-12-08, login verified on preview
- Next steps: job checklist/photos, CRM import, Business Rules UI

## Phase 3 — step 2a (team & schedule), PR #15
- [x] Field workers (`/admin/tim`): name, WhatsApp, skills, active flag; time off (cuti/libur)
- [x] Assign team + lead per booking, job length; auto status Dikonfirmasi ↔ Petugas ditugaskan
- [x] No double booking: app check + DB exclusion constraint (job length + 60 min travel buffer)
- [x] Team released on cancel, moved on reschedule ("Pindah jadwal" with reason)
- [x] Weekly schedule (`/admin/jadwal`), filter per worker; WhatsApp job brief per worker
- [x] Owner: apply migration 20261210090000 before deploy (docs/DEPLOY_TEAM_SCHEDULE.md) — done 2026-12-09
- [x] Owner: confirm travel buffer 60 min, default job 3 h, working hours 08:00–17:00 (`schedulingPolicy`) — confirmed 2026-12-09

## Price list 2026-12-08 (owner)
- Approved: all service prices (existing sofa/kasur/bantal/guling/jok kept; sofa kulit Rp125.000, kursi makan Rp45.000, kursi kantor Rp50.000, headboard Rp100.000, vacuum tungau Rp100.000/kasur; cleaning rumah/kos/apartemen/deep/specialized), monthly subscriptions, combo discount kept.
- Draft until owner approval + HPP validation: karpet per m² by type (Rp35.000–60.000; superseded by the 2027 tariff, D16), distance transport, surcharges, extra-worker fee, promos, bundles, corporate volume prices.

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

## Phase 2 — done (PR stacked on Phase 1)
- [x] Supabase migration: customers, bookings, booking_items, status history, leads, audit_logs; RLS locked down
- [x] `POST /api/bookings` (server-side pricing, minimum order, snapshot, reference, rate limit, honeypot, WhatsApp fallback)
- [x] `POST /api/quotations` + `/corporate-cleaning` + `/request-quotation` form (loading, error, success states)
- [x] Blog infrastructure + 3 draft articles (kasur lembap, kapan sofa dicuci, bau karpet) awaiting owner review
- [x] Privacy policy updated for stored submissions
- [x] PGlite integration tests (real migration), API e2e

## Phase 2 — waiting on owner
- [x] Apply migration + set `DATABASE_URL`, `IP_HASH_SALT` (live 2026-12-08)
- [x] Review and publish the 3 draft articles (published 2026-12-09 on owner instruction)
- [x] Bundles → combo discount 10% (D4)
- [ ] Portfolio & testimonials: real photos and consented quotes (D11)
- [x] Subscriptions opened with cleaning services (D3)
- [ ] Printable/PDF quotation → moved to Phase 3 (needs the admin area to create quotations)

## Phase 1 — follow-ups
- [ ] Owner visual review on the Vercel preview (mobile + desktop)
- [ ] Lighthouse on the preview URL (could not run locally — no browser in the dev sandbox)
- [ ] Set production env vars: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_BING_VERIFICATION` (steps: `seo-deployment-checklist.md`)
- [ ] After merge: submit sitemap in Search Console; check Rich Results Test on `/` and `/cuci-sofa`

## Phase 2 backlog
See IMPLEMENTATION_ROADMAP.md.

## SEO / GEO / local (2026-12-08) — waiting on owner
- [x] GA4, Search Console, Bing Webmaster set up and sitemap submitted (2026-12-09)
- [ ] Google Business Profile (on hold by owner): remove street address, set 6 service areas, hours 08.00–17.00 daily, categories, services, real photos; send the profile share link (`local-seo-checklist.md`)
- [x] Payment: 50% down payment (D15). Drying time, durations, payment methods and visit preparation are explained by the admin on WhatsApp (owner 2026-12-09)
- [x] Deep Cleaning Dapur keeps the current "mulai dari" price; the admin clarifies on WhatsApp (owner 2026-12-09)
- [x] Coverage of Bandung timur/selatan and Kabupaten Bandung confirmed (D9)
- [x] Custom domain: hegarclean.site
- [ ] Start collecting consented before/after photos

