# Product Requirements — HegarClean Growth Platform

## Problem
HegarClean sells on-site furniture cleaning in Bandung Raya, mostly through WhatsApp. The old website was a single client-rendered page: Google could not rank individual services, prices were hidden in JavaScript, enquiries arrived unstructured, and there was no way to protect margin as the catalog grows.

## Goals (from master spec §2)
| Goal | Metric | Phase 1 lever |
|---|---|---|
| More organic traffic | Search Console clicks/impressions for target queries | Indexable service, pricing and area pages |
| More WhatsApp enquiries & bookings | `click_whatsapp`, `submit_booking` events | Sticky CTAs, pre-filled messages, estimate calculator |
| Higher order value (target Rp350.000) | Avg estimate in `submit_booking` | Minimum order + "add a service" suggestions |
| 40% contribution margin | Order-level margin (Phase 4) | Profitability engine ready, tested |
| Rp50 jt/month revenue | Completed-order revenue (Phase 4) | — |

## Users
- **Household customers** in Bandung, Cimahi, Lembang (mobile, WhatsApp-first).
- **Small businesses**: kos owners, villas, guest houses, offices (volume).
- **Owner/admin** (Phase 3+): confirm bookings, assign staff, record costs.

## Phase 1 scope (this milestone)
1. Next.js migration with static, indexable pages.
2. Configurable catalog with approval gates (published/draft, approved/proposed).
3. Service landing pages: cuci sofa, kasur, karpet, jok mobil.
4. Pricing page with all approved prices, minimum-order and transport rules.
5. Estimate calculator: multi-service visit, minimum-order progress bar, relevant suggestions (never auto-added), booking reference, WhatsApp hand-off. Clearly labelled as a request, not a reservation.
6. Catalog page with search + category filter (empty state).
7. Verified service-area pages (Bandung, Cimahi, Lembang).
8. Technical SEO: titles, descriptions, canonical, OG, sitemap, robots, 404, redirects, JSON-LD (Organization, LocalBusiness, Service + AggregateOffer, BreadcrumbList, FAQPage).
9. GA4 events + UTM capture without PII.
10. Privacy policy, terms.
11. Unit + e2e tests, CI.

## Out of scope for Phase 1
Booking persistence, admin, CRM, payments, invoices, blog CMS, corporate quotation form, portfolio uploads (Phases 2–5, see IMPLEMENTATION_ROADMAP.md).

## Acceptance criteria (spec §32) — status
| Criterion | Status |
|---|---|
| Existing functionality remains operational | ✅ All prior content (services, prices, FAQ, location, WhatsApp) preserved; unverifiable claims removed (AUDIT §3) |
| Responsive & accessible public pages | ✅ Mobile-first, semantic landmarks, labelled controls, skip link, focus styles, AA-contrast WhatsApp button. Visual review pending on preview (local browser unavailable) |
| Service pages indexable | ✅ Static HTML, in sitemap, canonical |
| SEO metadata generated | ✅ Verified on built output |
| Proposed pricing centrally configurable | ✅ `src/data/catalog.ts`, `src/data/packages.ts` |
| Minimum order validated | ✅ Engine + calculator + tests |
| Easy WhatsApp contact | ✅ Header, hero, sticky mobile bar, every service page, calculator |
| No private data exposed | ✅ No endpoints; analytics PII filter tested |
| Production build passes | ✅ |
| Automated tests pass | ✅ unit; e2e runs in CI |
| Vercel compatibility | ✅ |
| No unapproved production deployment | ✅ Preview only |

## Open questions for the owner
See TASKS.md → "Owner decisions".
