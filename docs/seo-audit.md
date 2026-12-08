# SEO audit — 2026-12-08

Scope: production `https://hegarclean-bandung.vercel.app` (Vercel project `hegarclean-wgcr`) and the `frontend/` Next.js 16 app on `main` after PR #6.
Method: rendered HTML of every sitemap URL fetched with a script, HTTP checks with `curl` under several crawler user-agents, code review. Lighthouse and PageSpeed Insights could **not** be run (no browser in the dev sandbox; the anonymous PSI API quota was exhausted), so there are no lab or field Core Web Vitals figures in this audit.

Severity: **P0** critical, **P1** high, **P2** medium, **P3** optional.

## What was already in good shape

| Area | Finding |
|---|---|
| Rendering | All public pages are static (SSG) or prerendered; service, price and FAQ content is in the server HTML. FAQ uses native `<details>`. |
| Status codes | Unknown URLs return 404 with the custom page; trailing slash 308-redirects to the bare path; legacy paths 308 (`src/config/redirects.json`). |
| Indexability | 24 sitemap URLs, all `index, follow`, each with a self-referencing absolute canonical. Previews are `noindex` (`VERCEL_ENV=preview`). Drafts 404 in production. |
| On-page | Exactly one `<h1>` per page, `lang="id"`, unique titles (≤ 65 chars) and descriptions, Open Graph + Twitter cards, visible breadcrumbs + `BreadcrumbList`. |
| Crawler access | Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, GPTBot and ClaudeBot user-agents all got HTTP 200; no WAF/bot challenge on public pages. `/admin` is protected by Supabase Auth, not by robots.txt. |
| Structured data | No fake `AggregateRating`/`Review`; ratings only render when `verifiedClaims` holds sourced figures. |

## Findings and status

| # | Sev | Finding | Status |
|---|---|---|---|
| 1 | P1 | Sitemap `lastmod` was the **build time** on every URL, so it changed on every deploy without a content change (artificial freshness; search engines learn to ignore it). | Fixed: dates come from content (`CONTENT_UPDATED`, post `updatedAt`). |
| 2 | P1 | Street address and exact coordinates were published although the team always travels to the customer (service-area business). Google Business Profile rules say to hide the address in that case; the website and schema must match. | Fixed: owner decision 2026-12-08. Only "Parongpong, Kabupaten Bandung Barat" is shown; no `streetAddress`, `postalCode` or `geo`. |
| 3 | P1 | "Cuci Kasur **mulai Rp19.000**/buah" in the service lists, `Service` offers and catalog: Rp19.000 is the **pillow** price. Misleading for "harga cuci kasur" searches. | Fixed: pillows, bolsters, headboard and vacuum-only are `accessory` items; mattress now starts at Rp235.000. |
| 4 | P1 | GA4 and Search Console verification are coded but **not configured** in production (no `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_GSC_VERIFICATION`). No measurement exists yet. | Manual (owner): see `seo-deployment-checklist.md`. |
| 5 | P1 | Site runs on a `*.vercel.app` subdomain. A brand domain is stronger for entity recognition, GBP consistency and links, and moving later costs a migration. | Recommendation, owner decision. |
| 6 | P2 | Entity markup was split: an `Organization` on every page and a separate `LocalBusiness` only on `/`, linked by `parentOrganization`. No `WebSite`, no opening hours, no catalog. | Fixed: one `LocalBusiness` `@id` (`/#business`) on every page + `WebSite`; services, catalog, articles and the about page reference it. |
| 7 | P2 | Opening hours unconfirmed ("buka mulai pukul 08.00"). | Fixed: owner confirmed every day 08.00–17.00 WIB; visible + `openingHoursSpecification`. |
| 8 | P2 | No page stating the business facts in one place (what, where, hours, contact, how to order). | Fixed: `/tentang-kami`. |
| 9 | P2 | robots.txt allowed all bots, including model-training crawlers, without a recorded decision. | Fixed: owner chose to block training crawlers; search crawlers stay allowed. See `geo-strategy.md`. |
| 10 | P2 | Analytics events did not cover phone clicks, calculator completion or booking start; AI-assistant referrals not identifiable. | Fixed: see `seo-monitoring.md`. |
| 11 | P2 | No original photography anywhere (only the logo). The earlier stock living-room photos were unused but still deployed. | Unused stock photos deleted. Real photos are an owner action (`local-seo-checklist.md`). |
| 12 | P2 | No published articles: the 3 drafts in `src/data/posts.ts` await owner review, so `/blog` is out of the sitemap. | Owner action; see `content-calendar-90-days.md`. |
| 13 | P3 | Two meta descriptions over 160 characters (`/jasa-cleaning`, `/corporate-cleaning`). | Fixed. |
| 14 | P3 | `Host:` line in robots.txt (Yandex-only directive). | Removed. |
| 15 | P3 | Review request template only asked for a review. | Rewritten to ask every customer for honest feedback first, no incentive. |
| 16 | P3 | "Deep Cleaning Dapur mulai Rp125.000" comes from the **fridge** item; the kitchen itself starts at Rp250.000. | Open: owner to decide whether the fridge counts as the starting price. |
| 17 | P3 | JavaScript on `/` is ~187 KB gzip, ~150 KB of it the React/Next runtime. LCP element is text (no hero image), one font family self-hosted with `display: swap`. | No change; re-measure with PageSpeed Insights after deploy. |
| 18 | P3 | Live TTFB 0.3–0.4 s warm; one cold request took 5.6 s. | Static pages are CDN-cached; watch field data in Search Console. |

## Not verified here
- Rich Results Test / Schema.org Validator: run after deploy (needs a browser; see deployment checklist).
- Vercel Firewall / Bot Protection settings in the dashboard: not inspected (no dashboard access); behaviour tested only by requests.
- Crawler identity: Google, Bing, OpenAI and Perplexity publish IP ranges for verification; nothing on this site needs to trust a user-agent string, because nothing is gated on it.
