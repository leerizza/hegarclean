# Local SEO and Google Business Profile checklist

For the owner. Nothing here has been changed on any external profile: every item needs the owner's login.

## 1. Business identity (must be identical everywhere)

| Field | Value (source: `src/config/site.ts`) |
|---|---|
| Name | Hegar Clean |
| Phone / WhatsApp | 0817-7994-4683 (+62 817-7994-4683) |
| Website | https://hegarclean.site (custom domain since 2026-12-08; www and the old .vercel.app host redirect here) |
| Address | **hidden**: service-area business. Base district: Parongpong, Kabupaten Bandung Barat |
| Service areas | Kota Bandung, Kabupaten Bandung, Cimahi, Lembang, Padalarang, Parongpong, Bandung Barat |
| Hours | Every day 08.00–17.00 WIB |
| Email | admin@hegarclean.site |
| Instagram | @hegarclean.id |

Use the same spelling of "Hegar Clean" everywhere. Do not add keywords to the business name (e.g. "Hegar Clean Jasa Cuci Sofa Bandung"): that breaks Google's naming rules and can get the profile suspended.

## 2. Google Business Profile

- [ ] Confirm the profile exists and is verified, then send the **share link** (`maps.app.goo.gl/...`) so `googleMapsUrl` in `site.ts` can point at it instead of a name search.
- [ ] **Remove the street address** from the profile and enter service areas instead (Google: "If you don't serve customers at your business address, remove your address"). Up to 20 areas; use the six above.
- [ ] Hours: every day 08.00–17.00. Add special hours for holidays (Lebaran) when the team is off.
- [ ] Categories, to be checked in the GBP category picker because the names must match Google's list exactly: primary **Carpet cleaning service** (or **Upholstery cleaning service**, whichever matches more orders); secondary **House cleaning service**, **Upholstery cleaning service**, **Mattress cleaning service** if offered in the list. Do not add categories for services that are not sold.
- [ ] Description (≤ 750 characters), factual:
  > Hegar Clean melayani cuci sofa, kasur, karpet, kursi, dan jok mobil langsung di lokasi pelanggan, serta cleaning rumah, kos, dan apartemen. Tim datang membawa mesin ekstraksi dan bahan pembersih; pelanggan cukup menyediakan listrik dan air. Area layanan: Kota Bandung, Cimahi, Lembang, Padalarang, Parongpong, dan Bandung Barat. Harga tercantum per item di website. Pemesanan dan konfirmasi jadwal lewat WhatsApp.
- [ ] Services: add each service with its starting price exactly as on the website (cuci sofa mulai Rp95.000/dudukan, cuci kasur mulai Rp235.000, cuci karpet mulai Rp32.000/m² per sisi, dua sisi Rp64.000/m², …).
- [ ] Website button → home page. Booking/appointment link → `https://hegarclean.site/harga#estimasi`. Add the WhatsApp chat option if GBP offers it.
- [ ] Photos: only real ones. Team at work, equipment (extraction machine, vacuum), before/after of real jobs **with the customer's permission**, the team's vehicle if branded. No stock photos, no AI images. Do not show house numbers, faces of customers or personal items without consent.
- [ ] Posts/updates: when something real changes (new service, holiday schedule, price change). No filler posts.
- [ ] Q&A: answer with the same facts as the website FAQ.

## 3. Reviews

- Ask **every** customer after **every** completed job, not only the happy ones. Never offer a discount, gift or other incentive for a review. Never buy reviews or write them for customers.
- Template (`templates.reviewRequest` in `src/lib/whatsapp.ts`):
  > Halo Kak {nama}, terima kasih sudah memakai jasa Hegar Clean.
  >
  > Bagaimana hasil pengerjaannya? Kalau ada yang kurang, kabari kami lewat chat ini supaya bisa kami perbaiki.
  >
  > Kalau berkenan, Kakak juga bisa menulis ulasan di Google, apa adanya: {link ulasan}
- Get the review link from GBP ("Ask for reviews" → copy link).
- Reply to every review, positive or negative, briefly and factually. On a complaint: apologise for the specific problem, say what was done or offer to discuss it on WhatsApp. Never reveal customer details in a reply.
- Once there is a stable rating, enter the figures **with a screenshot as source** in `verifiedClaims` (`site.ts`). Only then may the site show the count.

## 4. Other profiles (consistency, not volume)

- [ ] Instagram bio: same name, phone, areas, website link.
- [ ] Bing Places for Business: import from Google Business Profile (keeps data identical).
- [ ] Apple Business Connect (Apple Maps): optional, same data.
- [ ] Facebook page if one is used: same data.
- [ ] Local directories: only real, relevant ones that the owner can maintain. No mass submission services.

## 5. Real proof for the website (case studies and gallery)

Collect from each suitable job, with the customer's written OK (WhatsApp is fine):
- service type, general area (kecamatan, not the address), item condition before, method used, result, any limit (e.g. a stain that faded but did not disappear);
- before and after photos from the same angle and light, no faces, no house numbers.

When there are 6–10 of these, a `/hasil-pengerjaan` page becomes worthwhile, with descriptive file names (e.g. `hasil-cuci-sofa-kain-cimahi.webp`) and alt text describing what the photo actually shows.

Never publish payment proof, WhatsApp screenshots or anything that identifies a customer.

## 6. Ethical off-page

Good: genuine customer recommendations, partnerships with kos/apartment/villa managers who actually use the service, local news or community features about real work.
Never: bought backlinks, link networks, fake forum or social posts, review swaps, directory spam.
