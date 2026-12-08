# GEO / AEO strategy: AI search and answer engines

Goal: when someone asks Google (AI Overviews / AI Mode), ChatGPT search, Perplexity, Copilot, Gemini or Claude about cuci sofa/kasur/karpet or house cleaning in Bandung, the answer can identify Hegar Clean correctly: what it does, where, prices, hours, how to order, and its limits. Nothing here guarantees a mention or citation.

## What the official documentation says (checked 2026-12-08)

| Source | Key point |
|---|---|
| Google, *AI features and your website* | No special markup, schema or files are needed for AI Overviews/AI Mode; a page must be indexed and eligible for a snippet. Google Search **ignores llms.txt** ("will neither harm nor help"). Inclusion in Search generative AI features can be managed in Search Console. |
| Google, *Google-Extended* | Controls use for training Gemini models and grounding in non-Search products. "Doesn't impact a site's inclusion in Google Search nor is it used as a ranking signal." |
| OpenAI, *Bots* | `OAI-SearchBot` = ChatGPT search (blocked sites are not shown in search answers). `GPTBot` = training only. `ChatGPT-User` = user-initiated fetches; robots.txt may not apply. Settings are independent. |
| Perplexity, *Bots* | `PerplexityBot` = search index, not training. `Perplexity-User` = user-initiated, generally ignores robots.txt. |
| Anthropic, *crawler article* | `ClaudeBot` = training; `Claude-SearchBot` = search; `Claude-User` = user-initiated. All honour robots.txt. |
| Microsoft | Copilot answers draw on the Bing index → `Bingbot` (not re-checked in this round). |

Not re-verified today: Applebot-Extended, CCBot, meta-externalagent and Bytespider are listed from the vendors' published crawler docs as training crawlers.

## Crawler policy (owner decision 2026-12-08: block training, allow search)

| Crawler | Purpose | Policy |
|---|---|---|
| Googlebot, Bingbot | search, AI Overviews/AI Mode, Copilot | allowed |
| OAI-SearchBot, PerplexityBot, Claude-SearchBot | AI search indexes | allowed |
| ChatGPT-User, Perplexity-User, Claude-User | a user asked the assistant to open the page | allowed (they fall under `*`) |
| GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, meta-externalagent, Bytespider | model training | **disallowed** |

Implications recorded for the owner: blocking training crawlers does not remove the site from any of the search products above. It means the site's text will not be used to train future models. Base models may therefore "know" less about Hegar Clean from training data, but current AI search answers are built from live retrieval, which stays allowed. To reverse: remove the names from `TRAINING_CRAWLERS` in `src/app/robots.ts`.

Other layers checked:
- **CDN/WAF:** public pages answered HTTP 200 to every crawler user-agent tested, so there is no challenge or block. If Vercel Bot Protection or Attack Mode is ever enabled, keep verified bots allowed. Not inspected in the dashboard.
- **Rate limiting:** only `/api/*` write endpoints are rate-limited; public pages are static and CDN-served.
- **Auth:** only `/admin` (Supabase Auth). robots.txt is not used as security.
- **Identity:** nothing is gated on user-agent, so no spoofing risk. If gating is ever added, verify with the vendors' published IP ranges or reverse DNS, never by user-agent alone.

## Making the business unambiguous

1. **One entity, one set of facts.** Name, phone, district, hours, areas and prices come from `src/config/site.ts`, `src/config/areas.ts` and `src/data/catalog.ts`. Pages, JSON-LD, `llms.txt` and WhatsApp templates all read from there, so they cannot disagree.
2. **`/tentang-kami`** states the facts in plain sentences and a short table: service-area business based in Parongpong, areas, hours, minimum order, transport rule, services with starting prices, how ordering works, contact.
3. **Direct answers first.** Service pages open with what is done and the price; FAQs answer in the first sentence and then explain. Questions are not invented to fill a quota, and the same FAQ is not repeated across pages.
4. **Limits are stated** (not every stain comes out; leather sofas; drying depends on weather; final price confirmed by admin). AI answers are more accurate when limits are written down.
5. **Off-site consistency** matters as much: Google Business Profile, Instagram bio and any directory must use the same name, phone, district, hours and website (`local-seo-checklist.md`).

## llms.txt
Implemented at `/llms.txt` (`src/app/llms.txt/route.ts`), generated from the same config: description, service-area statement, areas, hours, how to order, minimum order, transport rule, service links with starting prices, policies. No private or internal data. It is a low-cost convenience for tools that read it. It is **not** a ranking factor, and Google ignores it.

## What we do not do
No hidden text, no prompts or instructions aimed at AI systems, no question-and-answer rewriting of every paragraph, no content written only to be cited, no fake reviews or ratings.

## Measuring it
See `seo-monitoring.md`: AI referral tracking (`ai_source`) and a fixed set of test prompts run monthly.
