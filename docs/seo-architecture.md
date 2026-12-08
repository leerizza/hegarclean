# SEO architecture

Supersedes the URL map and structured-data sections of `SEO_STRATEGY.md`.

## URL map (no URLs were renamed in this round)

The brief suggested `/layanan/cuci-sofa`, `/artikel`, `/kontak`, `/faq`, `/hasil-pengerjaan`. The existing URLs are already short, descriptive and indexed, so they are **kept**: moving them would cost a redirect hop and re-indexing for no gain.

| URL | Purpose | Indexed | Notes |
|---|---|---|---|
| `/` | brand + main services, price board, FAQ | yes | `OfferCatalog` |
| `/jasa-cleaning` | catalog of every service | yes | |
| `/cuci-sofa`, `/cuci-kasur`, `/cuci-karpet`, `/cuci-jok-mobil`, `/cuci-kursi` | one page per furniture service | yes | `Service` + `AggregateOffer`, FAQ |
| `/jasa-cleaning/{rumah,kosan,apartemen,pasca-renovasi,kamar-mandi,dapur,kaca-balkon}` | cleaning services | yes | same |
| `/harga` | full price list + calculator | yes | `OfferCatalog` |
| `/area-layanan`, `/area-layanan/{bandung,cimahi,lembang}` | coverage | yes | only verified areas with distinct content |
| `/corporate-cleaning`, `/request-quotation` | B2B | yes | |
| `/langganan` | subscriptions | yes | |
| `/tentang-kami` | **new**: business profile and contact (replaces the need for `/kontak`) | yes | `AboutPage` |
| `/blog`, `/blog/<slug>` | articles | only when a post is published | `Article` |
| `/paket-cleaning` | bundles (replaced by combo discount) | no | out of sitemap |
| `/kebijakan-privasi`, `/syarat-ketentuan` | policies | yes | |
| `/llms.txt` | **new**: plain-text site map for AI tools | n/a | generated |
| `/admin/*`, `/api/*` | private | no | auth-protected; disallowed in robots.txt; never in the sitemap |

`/faq` is not created: FAQs live next to the service they answer (home has the general ones). A separate page would duplicate them.
`/hasil-pengerjaan` is not created until there are real, consented photos (see `local-seo-checklist.md`). An empty gallery would be a thin page.

## Hostname, slashes, redirects
- Canonical host: `NEXT_PUBLIC_SITE_URL` (today `https://hegarclean.site`, also the code default in `src/config/env.ts`). Every canonical, OG URL, sitemap URL and JSON-LD `@id` derives from it.
- No trailing slash; `/path/` 308-redirects to `/path`.
- Legacy redirects: `src/config/redirects.json` (permanent).
- When a custom domain is added: set it as the primary domain in Vercel (other hosts 308 to it), change `NEXT_PUBLIC_SITE_URL`, redeploy, add the new property in Search Console and Bing.

## Metadata
`buildMetadata()` in `src/lib/seo.ts`: absolute canonical, `index/noindex`, OG + Twitter with `/images/og-default.jpg` (1200×630, built by `scripts/make-og-image.mjs`). Titles ≤ 65 characters with the brand appended when it fits; descriptions ≤ 160.

## Structured data (JSON-LD)

One business entity, referenced everywhere by `@id`:

```
WebSite            /#website     publisher → /#business              (every page)
LocalBusiness      /#business    address (district only), areaServed,
                                 openingHoursSpecification, contactPoint,
                                 logo, sameAs: Instagram              (every page)
  + hasOfferCatalog → Offer (minPrice, IDR) → Service @id             (/ and /harga)
Service            <page>#service provider → /#business, AggregateOffer (service pages)
BreadcrumbList                                                         (inner pages)
FAQPage                                                                (pages with visible FAQs)
Article            author/publisher → /#business, isPartOf → /#website (published posts)
AboutPage          /tentang-kami#webpage about → /#business
```

Rules:
- Markup only states what the page shows. Prices come from approved catalog items; `accessory` items (pillows, headboard, vacuum-only) are excluded from "mulai" prices.
- No `AggregateRating` or `Review` until `verifiedClaims` in `src/config/site.ts` holds a sourced Google figure. Even then, Google does not show stars for self-served `LocalBusiness` reviews.
- No street address, postcode or coordinates (service-area business, owner decision 2026-12-08).
- `FAQPage` is kept for meaning; Google limits FAQ rich results to a few authoritative sites, so do not expect them.
- `LocalBusiness` is used rather than a more specific type because schema.org has no cleaning-service subtype.

## Sitemap
`src/lib/sitemap.ts`: indexable URLs only. `lastmod` is a content date: `CONTENT_UPDATED` for pages without their own date, `updatedAt` for posts. Bump it only when the visible content changes.

## robots.txt
`src/app/robots.ts`: model-training crawlers are disallowed; everything else may crawl all public pages except `/admin` and `/api`. Details and reasoning are in `geo-strategy.md`.
