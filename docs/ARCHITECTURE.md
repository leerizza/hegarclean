# Architecture

## Current (Phase 1)

```
Browser ──HTTPS──▶ Vercel (Next.js 16, App Router, static HTML)
   │                    └─ all public pages pre-rendered at build time (SSG)
   └──▶ wa.me/6281779944683?text=…   (customer sends the message themselves)
   └──▶ Google Analytics 4 (optional, NEXT_PUBLIC_GA_ID)
```

- **Framework:** Next.js 16 App Router + React 19 + TypeScript (strict) + Tailwind CSS 3. Replaces Create React App, which cannot server-render.
- **Rendering:** every public route is static (`○`/`●` in `next build`). No server runtime is needed today, so hosting cost is zero beyond the Vercel plan.
- **No database yet.** Catalog, prices and rules live in typed modules; Phase 2 moves them into the database with the same shape.

### Source layout (`frontend/`)

| Path | Responsibility |
|---|---|
| `src/config/` | Business configuration: `site.ts` (NAP, verified claims), `rules.ts` (minimum order, transport, surcharges, profitability), `areas.ts`, `redirects.json`, `env.ts`, `navigation.ts` |
| `src/data/` | Catalog content: services, packages/subscriptions/B2B tiers, FAQ, testimonials/portfolio |
| `src/lib/money.ts` | Integer-Rupiah arithmetic, basis points, rounding |
| `src/lib/pricing/` | Pure engines: `quote.ts` (estimate + minimum order + surcharges), `transport.ts`, `profitability.ts` (HPP, margin, minimum selling price, discount guard), `override.ts` (owner override + audit record) |
| `src/lib/catalog.ts` | Visibility rules (published/operational/approved), starting price, honest package savings |
| `src/lib/seo.ts`, `src/lib/sitemap.ts` | Metadata, canonical, JSON-LD builders, sitemap entries |
| `src/lib/whatsapp.ts` | wa.me links, message templates, phone normalisation, booking reference |
| `src/lib/analytics.ts` | GA4 events with PII filtering, UTM capture |
| `src/components/site/` | Header, footer, sticky mobile CTA, breadcrumbs, JSON-LD, analytics |
| `src/components/sections/` | Page sections, estimate calculator, service detail template |
| `src/app/` | Routes (see SEO_STRATEGY.md for the URL map) |
| `tests/unit/` | Vitest (pricing, rules, catalog, SEO, privacy) |
| `tests/e2e/` | Playwright (mobile + desktop booking flow) |

### Design principles

1. **One source of truth.** No page hard-codes a price, minimum or fee; all read `src/config` / `src/data` through `src/lib/catalog.ts`.
2. **Pure pricing functions.** `calculateQuote()` takes ids + quantities, looks prices up itself and never trusts a client price. The same function will run inside the Phase 2 booking API for authoritative validation.
3. **Integer money.** Rupiah are integers, percentages are basis points; area/weight quantities are scaled before a single half-up rounding.
4. **Approval gates.** Anything `proposed`/`draft` is invisible publicly. `NEXT_PUBLIC_PREVIEW_DRAFTS=true` (preview deployments only) shows it with a "usulan" badge and `noindex`.

## Target (Phases 2–5)

```
Next.js on Vercel
 ├─ Public pages (SSG/ISR, revalidated on catalog change)
 ├─ Route handlers /api/*  (Vercel Functions, Node runtime)
 │    ├─ POST /api/bookings   → validate with calculateQuote(), persist, return reference
 │    ├─ POST /api/quotations → B2B lead
 │    └─ /api/admin/*         → session + role check on every call
 ├─ /admin (noindex, auth required)
 └─ Postgres (Neon via Vercel Marketplace, free tier)  ← owner approval required
```

- **Why Postgres instead of the template MongoDB:** the template database holds no data, is not deployed, and the platform is dominated by financial records that need foreign keys, unique constraints, transactions and exact numeric types. A managed Postgres free tier costs Rp0 at current volume.
- **Auth:** owner/admin/staff only (customers never log in in Phase 3). Use a maintained library (Auth.js or Better Auth) with e-mail magic link or passkeys; roles enforced server-side.
- **Spam protection:** honeypot + per-IP rate limit on public POST endpoints; Vercel BotID if abuse appears.
- **Files (before/after photos):** Vercel Blob, private bucket for job evidence, public for approved portfolio.
- **WhatsApp Cloud API (Phase 5, optional):** server-side only, token in Vercel env; no bulk/unsolicited sends.

## Environments

| Env | URL | Indexing | Drafts |
|---|---|---|---|
| Production | `NEXT_PUBLIC_SITE_URL` (currently `hegarclean-bandung.vercel.app`) | index | hidden |
| Preview | Vercel preview URL per branch/PR | noindex (automatic via `VERCEL_ENV=preview`) | optional via `NEXT_PUBLIC_PREVIEW_DRAFTS=true` |
| Local | `localhost:3000` | n/a | optional |

See `frontend/.env.example` for every variable.

## Deployment

- Vercel project root directory: **`frontend`** (unchanged). `frontend/vercel.json` pins framework `nextjs`, `npm ci`, `next build`.
- CI: `.github/workflows/frontend-ci.yml` runs lint → typecheck → unit tests → build → Playwright e2e on every PR.

## Rollback

- **Instant:** Vercel dashboard → Deployments → previous production deployment → *Promote to Production* (or `vercel rollback`). The previous CRA build stays available as a deployment.
- **Code:** `git revert` the merge commit on `main`; Vercel redeploys.
- No database migrations exist in Phase 1, so rollback has no data implications.
