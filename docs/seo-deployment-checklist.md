# SEO deployment checklist

## Before merge (developer)
- [x] `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` pass
- [x] Rendered HTML checked locally: robots.txt, llms.txt, sitemap lastmod, JSON-LD on `/`, `/harga`, `/cuci-kasur`, `/tentang-kami`
- [ ] CI (e2e) green on the PR
- [ ] Owner checks `/tentang-kami` and the footer on the Vercel preview

## Right after merge (developer)
- [ ] `curl https://hegarclean-bandung.vercel.app/robots.txt`: training group present, `*` allows `/`
- [ ] `/sitemap.xml` lists 25 URLs (incl. `/tentang-kami`) with `lastmod` 2026-12-08, not today's time
- [ ] `/llms.txt` returns text, no street address
- [ ] Google **Rich Results Test** on `/`, `/harga`, `/cuci-sofa`, `/tentang-kami`: no errors (warnings for optional fields are acceptable)
- [ ] **Schema.org Validator** on the same URLs

## Owner: accounts and environment variables (Vercel project `hegarclean-wgcr`, type **Config**, Production)
1. **Google Analytics 4**: create a property (time zone Asia/Jakarta, currency IDR) and a Web data stream for the site URL. Copy the Measurement ID `G-XXXXXXX` → `NEXT_PUBLIC_GA_ID`.
   - In GA4: mark `whatsapp_click`, `phone_click`, `booking_submit`, `request_quotation` as **key events**; register `ai_source`, `placement`, `service_id` as event-scoped custom dimensions.
2. **Google Search Console**: add a *URL-prefix* property for the site URL, choose "HTML tag", copy only the `content` value → `NEXT_PUBLIC_GSC_VERIFICATION`.
3. **Bing Webmaster Tools**: the easiest route is "Import from Google Search Console". If verifying separately, choose the meta tag and copy the `content` → `NEXT_PUBLIC_BING_VERIFICATION`.
4. Redeploy production (NEXT_PUBLIC_* values are built in): push an empty commit to `main` or use "Redeploy" on the production deployment.
5. Click **Verify** in Search Console and Bing.
6. Submit `https://hegarclean-bandung.vercel.app/sitemap.xml` in both.
7. Search Console → URL Inspection → request indexing for `/`, `/harga`, `/cuci-sofa`, `/cuci-kasur`, `/cuci-karpet`, `/tentang-kami`.
8. Search Console settings: leave "Search generative AI features" **on** (needed for AI Overviews / AI Mode).

Never invent or copy IDs from elsewhere: each value must come from the owner's own accounts.

## Custom domain (when decided)
1. Buy the domain; add it in Vercel → Domains; make it **primary** (the `.vercel.app` host then 308-redirects).
2. Set `NEXT_PUBLIC_SITE_URL` to the new origin, redeploy.
3. New Search Console + Bing properties; submit the sitemap; the old host's redirects carry the signals.
4. Update GBP website, Instagram bio and every profile in `local-seo-checklist.md` §4.

## When content changes later
- Bump `CONTENT_UPDATED` in `src/lib/sitemap.ts` (or the post's `updatedAt`) only when the visible content changes.
- New service or area page: it must be verified and operational, have distinct content, and be added through the catalog/areas config (the sitemap and llms.txt follow automatically).
