# SEO and GEO monitoring

Nothing can be measured until GA4 and Search Console are configured (`seo-deployment-checklist.md`). The first month's numbers are the **baseline**; do not compare against assumptions.

## Analytics events (GA4, `src/lib/analytics.ts`)

| Event | When | Key event? |
|---|---|---|
| `service_page_view` | a service page is shown | no |
| `whatsapp_click` | any WhatsApp button/link (`placement` says which) | **yes** |
| `phone_click` | a `tel:` link (footer, about page) | **yes** |
| `booking_start` | first item added in the calculator (once per page view) | no |
| `price_calculator_complete` | the calculator first reaches a valid quote (minimum met), once per page view | no |
| `booking_submit` | "Kirim rincian ke WhatsApp" pressed, with value and booking reference | **yes** |
| `request_quotation`, `generate_lead` | B2B form submitted | **yes** |
| `select_service`, `add_to_cart` | calculator interactions | no |

Privacy: parameters are whitelisted; names, phone numbers, addresses and e-mails are never sent (values that look like a phone number or e-mail are dropped). Google Signals and ad personalisation are off.

Duplicate prevention: one-time events use `trackOnce`, and WhatsApp/phone events fire only on click.

Event names changed in this round (`click_whatsapp` → `whatsapp_click`, `view_service` → `service_page_view`, `submit_booking` → `booking_submit`). GA4 had never been configured, so no history is split.

### Separating organic, paid and AI traffic
- GA4 → Reports → Acquisition → Traffic acquisition, by *Session default channel group*: **Organic Search** vs **Paid Search/Paid Social**. Paid campaigns must use UTM tags so they never land in Organic.
- AI assistants: every event carries `ai_source` (`chatgpt`, `perplexity`, `gemini`, `copilot`, `claude`, `meta_ai`, `deepseek`) when the visit's referrer or `utm_source` identifies one. Register `ai_source` as an event-scoped **custom dimension** in GA4 to report on it. Also add a custom channel group "AI assistants" matching source `chatgpt.com|perplexity.ai|gemini.google.com|copilot.microsoft.com|claude.ai`.
- Limitation: many AI-originated visits arrive without a referrer (apps, copy-pasted links) and show up as Direct. AI traffic is **undercounted**, and this cannot be fixed.

## Monthly KPIs

| Metric | Source |
|---|---|
| Indexed pages vs sitemap (24–25 URLs) | Search Console → Pages |
| Impressions, clicks, CTR, average position, overall and per page | Search Console → Performance |
| Non-branded vs branded clicks (filter query contains/does not contain "hegar") | Search Console |
| Queries for each mapped keyword (`keyword-mapping.md`) | Search Console |
| GBP: searches, views, calls, website clicks, direction requests (should be ~0 for a service-area business) | GBP → Performance |
| Organic `whatsapp_click`, `booking_submit`, `phone_click` | GA4, channel = Organic Search |
| Bookings stored with organic attribution | admin dashboard / `bookings.acquisition` |
| AI referral sessions and key events by `ai_source` | GA4 |
| Core Web Vitals (field) | Search Console → Core Web Vitals; PageSpeed Insights (lab, label as lab) |

## AI search test prompts (run monthly, same wording, logged-out where possible)

| # | Prompt |
|---|---|
| 1 | Rekomendasi jasa cuci sofa di Bandung |
| 2 | Jasa cuci kasur panggilan di Bandung |
| 3 | Berapa harga cuci karpet di Bandung? |
| 4 | Jasa deep cleaning rumah di Bandung |
| 5 | Apakah Hegar Clean melayani cuci karpet? |
| 6 | Bagaimana cara memesan layanan Hegar Clean? |
| 7 | Jam buka Hegar Clean |
| 8 | Hegar Clean melayani daerah mana saja? |

Platforms: Google (AI Overview / AI Mode), ChatGPT (search on), Perplexity, Gemini, Copilot.

Log each run in a spreadsheet with these columns: date, platform, prompt, brand mentioned (y/n), website cited (y/n), information accurate (y/n + what was wrong), sources the answer cited.

Answers vary by location, time, account and model version. Treat one run as an anecdote, and look at the trend over months. Wrong facts in an answer usually trace back to an inconsistent profile somewhere: fix the source, not the prompt.

## Quarterly
Re-check robots.txt policy against vendor docs (crawler names change), re-run the audit script on all sitemap URLs, refresh `keyword-mapping.md` from real Search Console queries.
