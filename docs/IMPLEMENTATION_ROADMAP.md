# Implementation Roadmap

Each phase is an independently reviewable PR, deployed to a Vercel preview, approved by the owner, then merged.

## Phase 1 — SEO & customer acquisition ✅ (this PR)
Repository audit · Next.js migration (SSG) · configurable catalog with approval gates · 4 service landing pages · pricing page · minimum-order rules + progress bar + suggestions · estimate calculator → WhatsApp with booking reference · catalog search/filter · verified area pages · technical SEO (metadata, canonical, OG, sitemap, robots, 404, redirects, JSON-LD) · GA4 events + UTM · privacy & terms · pricing/profitability/override engines with tests · CI.

## Phase 2 — Booking & revenue growth
Prerequisites: owner decisions in TASKS.md; approval of Postgres (free tier).
1. Postgres + migrations for catalog, rules, customers, bookings, audit logs; seed from current TS data.
2. `POST /api/bookings`: server-side `calculateQuote()`, persist, unique reference, rate limit + honeypot; calculator posts first, then opens WhatsApp.
3. Corporate landing page `/corporate-cleaning` + quotation form `/request-quotation` (stored as leads); printable quotation.
4. Activate approved bundles/subscriptions; `/paket-cleaning` and `/langganan` become indexable.
5. Portfolio + testimonials with real, consented content.
6. Blog (MDX in repo or DB), first 3 articles reviewed by owner.
7. Activate additional services as the owner confirms them.

## Phase 3 — Operational management
Admin (auth, roles, audit) · bookings list/calendar · status workflow · employees, skills, availability · assignment with conflict prevention · job checklist & before/after upload · CRM with CSV/XLSX import (mapping, preview, duplicates) · Settings → Business Rules UI (replaces TS config).

## Phase 4 — Financial management
Compensation rules · actual HPP entry · order profitability (estimated vs actual) · margin protection on discounts/quotations with owner approval · invoices (printable, immutable) · payments/partials/refunds · employee payouts · financial dashboard with date filters.

## Phase 5 — Growth & automation
Lead pipeline & follow-ups · recovery campaigns (manual WhatsApp, consent-aware) · subscription renewals · optional WhatsApp Business Cloud API · advanced attribution reports.

## Cost guardrails
Phase 1: Rp0 infrastructure beyond the existing Vercel plan. Later phases stay within free tiers (Neon/Supabase, Vercel Blob hobby limits) until volume justifies otherwise; any paid service requires owner approval. Note: Vercel Hobby is limited to non-commercial use — a commercial business site should run on Vercel Pro (owner to confirm current plan).
