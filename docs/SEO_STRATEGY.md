# SEO Strategy

> **Superseded (2026-12-08)** by the SEO/GEO documents: `seo-audit.md`, `keyword-mapping.md`, `seo-architecture.md`, `geo-strategy.md`, `local-seo-checklist.md`, `content-calendar-90-days.md`, `seo-monitoring.md`, `seo-deployment-checklist.md`. Kept for history. Where they differ, the newer documents win (e.g. the street address is no longer published, and analytics event names changed).

## Principles
- One page per real search intent, with content that answers it (prices, inclusions, drying time, how to order). No doorway pages, no keyword stuffing, no fabricated reviews or addresses.
- Only services the team delivers today and only verified areas get indexable pages. Drafts return 404 in production and never appear in the sitemap.
- NAP (name, address, phone) comes from `src/config/site.ts` and must match the Google Business Profile exactly.

## URL map

| URL | Intent / primary query | Status |
|---|---|---|
| `/` | jasa cuci sofa kasur karpet bandung (brand + category) | live |
| `/jasa-cleaning` | service catalog | live |
| `/cuci-sofa` | jasa cuci sofa bandung | live |
| `/cuci-kasur` | jasa cuci kasur / spring bed bandung | live |
| `/cuci-karpet` | jasa cuci karpet bandung | live |
| `/cuci-jok-mobil` | cuci jok mobil bandung | live |
| `/harga` | harga cuci sofa/kasur/karpet bandung | live |
| `/area-layanan` | coverage overview | live |
| `/area-layanan/bandung`, `/cimahi`, `/lembang` | "[service] [area]" | live — each has area-specific content |
| `/jasa-cleaning/rumah`, `/kosan`, `/apartemen`, `/kamar-mandi`, `/dapur`, `/pasca-renovasi`, `/kaca-balkon`, `/cuci-kursi` | jasa cleaning rumah/kos/… bandung | draft (404 until operational) |
| `/paket-cleaning`, `/langganan` | packages / subscriptions | live but `noindex` + not in sitemap until approved |
| `/corporate-cleaning` | jasa cleaning hotel / kos / kantor bandung (B2B furniture cleaning) | live (Phase 2) |
| `/request-quotation` | B2B conversion form | live (Phase 2) |
| `/blog`, `/blog/<slug>` | informational queries (see content plan) | infrastructure live; `noindex` and out of the sitemap until the first article is published |
| `/portfolio`, `/booking` | — | portfolio waits for real photos; booking happens in the `/harga` calculator |
| `/kebijakan-privasi`, `/syarat-ketentuan` | trust | live |

Legacy URLs: the old site had no paths besides `/` (hash links only). Defensive 308 redirects are in `src/config/redirects.json` (`/cuci-spring-bed → /cuci-kasur`, etc.).

## On-page
- Unique `<title>` ≤ 65 chars and description ≤ 160 chars per page (enforced by tests for service pages).
- One `<h1>` per page; sections use `<h2>`/`<h3>`.
- Canonical on every page from `NEXT_PUBLIC_SITE_URL`. Change it when the custom domain goes live — every canonical, OG URL and the sitemap follow.
- FAQ answers use native `<details>` so they are present in server HTML.
- Breadcrumbs (visible + `BreadcrumbList`).
- Internal links: home → services → related services; footer → all services + areas; areas → services.

## Structured data
| Type | Where | Notes |
|---|---|---|
| `Organization` | every page | logo, contact, Instagram |
| `LocalBusiness` | home | address, geo, `areaServed` = verified areas. **No `aggregateRating`** until verified figures are entered in `verifiedClaims` |
| `Service` + `AggregateOffer` (IDR) | service pages | low/high from approved prices only |
| `BreadcrumbList` | all inner pages | |
| `FAQPage` | home, service, area pages | FAQ rich results are limited by Google to authoritative sites; markup is kept for semantics, not expected to produce rich results |

Validate after deploy with Google's Rich Results Test and the Schema.org validator.

## Local SEO checklist (owner)
1. Claim/verify the Google Business Profile; category "Carpet cleaning service" / "Upholstery cleaning service".
2. Make the GBP name, address and phone identical to `site.ts`.
3. Set the GBP website to the canonical domain and service area to the verified areas.
4. Add real photos of the team and jobs to GBP and to `src/data/testimonials.ts` (portfolio).
5. Ask satisfied customers for reviews **without incentives** (template `reviewRequest` in `lib/whatsapp.ts`).

## Search Console & domain migration
1. Add property for the canonical domain; set `NEXT_PUBLIC_GSC_VERIFICATION` (HTML-tag token) in Vercel → redeploy.
2. Submit `/sitemap.xml`.
3. When moving to a custom domain: add domain in Vercel, set it as primary (Vercel 308-redirects the `.vercel.app` host), update `NEXT_PUBLIC_SITE_URL`, redeploy, use GSC *Change of address* if moving between verified domains.

## Content plan (blog — Phase 2, drafts until reviewed)
1. Berapa harga jasa cleaning rumah di Bandung? → links `/harga`
2. Perbedaan general cleaning dan deep cleaning → `/jasa-cleaning/rumah` (when live)
3. Tips membersihkan kamar kos → `/jasa-cleaning/kosan`
4. Cara mengatasi kasur lembap saat musim hujan → `/cuci-kasur`
5. Kapan sofa perlu dicuci? → `/cuci-sofa`
6. Cara menghilangkan bau pada karpet → `/cuci-karpet`
7. Checklist cleaning rumah sebelum pindahan
8. Checklist cleaning rumah setelah renovasi
9. Pentingnya perawatan kasur hotel → corporate page
10. Panduan memilih jasa cleaning profesional di Bandung
11. Berapa biaya cleaning apartemen di Bandung?
12. Keuntungan menggunakan jasa cleaning bulanan → `/langganan`

Each article: original, written from the team's real experience, `Article` schema, author, dates, 2–3 internal links. Never publish service-intent articles for services that are not operational.

## Measurement
GA4 events: `view_service`, `select_service`, `add_to_cart`, `click_whatsapp` (with `placement`), `submit_booking` (with estimate value and booking reference). Mark `click_whatsapp` and `submit_booking` as key events. Search Console for queries/CTR per page.
