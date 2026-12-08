# Hegar Clean — frontend

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 3 · Vitest · Playwright

## Develop

```bash
cp .env.example .env.local   # optional; defaults work for local dev
npm ci
npm run dev                  # http://localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm test            # unit tests (pricing, rules, catalog, SEO, privacy)
npm run build
npm run test:e2e    # Playwright, mobile + desktop (needs: npx playwright install --with-deps chromium)
npm run check       # lint + typecheck + test + build
```

## Where to change things

| Change | File |
|---|---|
| Prices, services, publish/approve | `src/data/catalog.ts` |
| Bundles, subscriptions, B2B tiers | `src/data/packages.ts` |
| Minimum order, transport, surcharges, margin target | `src/config/rules.ts` |
| Phone, address, Instagram, verified review numbers | `src/config/site.ts` |
| Service areas | `src/config/areas.ts` |
| Redirects for renamed URLs | `src/config/redirects.json` |
| FAQ | `src/data/faqs.ts` + per-service `faqs` |
| Real testimonials / before-after photos | `src/data/testimonials.ts` |
| Images | put originals in `assets/images/src`, run `npm run images` |

Only `approved` prices and `published` + `operational` services appear publicly. Set `NEXT_PUBLIC_PREVIEW_DRAFTS=true` on a preview deployment to review drafts (always noindex).

See `../docs/` for business rules and architecture.
