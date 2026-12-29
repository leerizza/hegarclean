# Business Rules

Source of truth: `frontend/src/config/rules.ts` (rules), `frontend/src/data/catalog.ts` and `packages.ts` (prices). Every rule has an approval status; only `approved` rules affect customers. Phase 3 moves these into the database behind *Admin → Settings → Business Rules* so changes no longer need a deploy.

## Money
- All amounts are integer Rupiah. Percentages are basis points (1% = 100 bps).
- Area/length/weight quantities allow at most the item's `qtyDecimals` (1 for m²/meter/kg). Line total = unit price × quantity with a single half-up rounding.
- Display: `Rp150.000`.

## Carpet tariff 2027 — `approved` (owner 2026-12-29)
Source: `CARPET_RATE_PER_SIDE` in `frontend/src/config/carpet-pricing.ts`. Nothing else may write the number down; a unit test scans `src/` for it.

- One side Rp32.000/m², two sides Rp64.000/m² of **physical** area. Two sides is the default.
- Price of one carpet = length × width × sides × Rp32.000. The catalog items `karpet-dua-sisi` / `karpet-satu-sisi` already include the sides in their per-m² price, so the engine multiplies only by the physical area.
- Length and width in meters: 0,1–50, at most 2 decimals, comma or dot. One rounding, to whole Rupiah.
- Examples (two sides): 2 × 2 m = Rp256.000; 1,5 × 2,5 m = Rp240.000; 3 × 4 m = Rp768.000.
- Stored bookings: one item per size, `quantity` = number of carpets, `unit_price` = price per carpet, size and area in `label`; length, width, area, sides and rate also in `pricing_snapshot.lines[].measured`. (`booking_items.quantity` holds one decimal, so an area such as 3,75 m² must not be stored there.)
- The old Rp30.000/meter item (`karpet-meter`) is `rejected`: refused for new bookings. Existing bookings keep their stored prices.
- The internal fuel cost of Rp30.000 per visit is an HPP input, not a customer transport fee, and is never shown publicly.

## Price approval
| Status | Meaning | Public? |
|---|---|---|
| `approved` | Confirmed by owner (all prices from the previous live site) | yes |
| `proposed` | Master-spec seed value awaiting owner review | no (preview only, badge "usulan") |
| `rejected` | Reviewed and declined by the owner; kept as a record | never, not even in preview |

`calculateQuote()` rejects `proposed` items unless explicitly allowed (preview). Client-supplied prices are ignored — the engine looks every price up by id.

## Service publication
Public only if `status = published` **and** `operational = true` **and** at least one approved price. Currently: Cuci Sofa, Cuci Kasur & Spring Bed, Cuci Karpet, Cuci Jok Mobil.

## Minimum order — `approved` (confirmed by owner 2026-12-08)
| Category | Minimum |
|---|---|
| General cleaning kos | Rp135.000 |
| General cleaning rumah / apartemen | Rp135.000 (price list 2026-12-08) |
| Deep cleaning | Rp225.000 |
| Furniture (sofa, kasur, karpet, kursi, jok mobil) | Rp150.000 |
| Specialized | Rp150.000 |
| Corporate | Rp500.000 |
| Subscription | Rp249.000 (whole package) |

Rules implemented in `calculateQuote()`:
- Per visit and per address; never per item.
- Services may be combined; mixed orders use the **highest** applicable minimum.
- Compared against service subtotal **after discount**; transport, surcharges, tax and tips excluded.
- Separate visits/addresses cannot be combined (one quote = one visit).
- General cleaning: minimum 2 hours; "Tambahan 1 jam" only together with a base package.
- Corporate volume minimums validated per item via tiers (e.g. kasur hotel ≥ 10).
- Unmet minimum → `valid: false` → the calculator disables "Kirim permintaan" and shows "Tambahkan layanan senilai RpX lagi…" with up to 3 relevant suggestions (same/related services, closest to the shortfall). Nothing is added without the customer clicking.
- Owner override: `authorizeOverride()` — owner role only, mandatory reason, produces a frozen audit record (approver, reason, original, modified, margin impact, timestamp). Persisted in Phase 3.

## Transport
- **Live (`approved`):** free when service subtotal after discount ≥ Rp300.000; otherwise confirmed by admin.
- **Proposed (price list 2026-12-08 §13), distance from the operational base:**

  | Distance | Order < Rp300.000 | Order ≥ Rp300.000 |
  |---|---|---|
  | 0–5 km | Rp15.000 | free |
  | >5–10 km | Rp25.000 | free |
  | >10–20 km | Rp40.000 | Rp20.000 |
  | >20 km | custom | custom |

  Unknown distance → manual confirmation. Boundaries are inclusive of the upper bound. Activation requires owner approval and a distance source.
- Parking/toll: confirmed per job, never estimated.

## Payment — `approved` (owner 2026-12-09)
A booking is locked with a 50% down payment of the confirmed order total after the admin confirms schedule and price; the remainder is paid after the work. Methods are given by the admin on WhatsApp. Source: `paymentPolicy` in `src/config/rules.ts` (shown in FAQ, terms and llms.txt).

## Surcharges — all `proposed` (price list 2026-12-08 §14)
| Rule | Range | Condition key |
|---|---|---|
| Heavy cleaning | 20–50% | `condition:heavy` |
| Night service | 20% | `time:night` |
| Public holiday | 15% | `date:holiday` |

Applied to the discounted service subtotal; one surcharge per condition key (no duplicates); percentage must be within range.
Extra hour = catalog add-on Rp60.000/jam (approved with the service). Extra worker fee: still to be set (`extraChargePolicy`). Parking and tolls: actual cost.

## Combo discount — `approved` (D4, kept by the owner with the 2026-12-08 price list)
10% off sofa/kasur/karpet/kursi when the visit has 2+ different kinds; bantal/guling do not count as a kind; capped at the minimum order and at free transport already reached.

## Promotions — all `proposed` (price list 2026-12-08 §15)
New customer 5% (max Rp25.000), repeat customer 5% (max Rp30.000), referral Rp25.000, seasonal configurable. Not stackable with each other or the combo discount. Not applied anywhere until approved and customer history exists (Phase 3). Never conditional on a Google review.

## Packages & subscriptions
- Subscriptions: `approved` (Kos Basic Rp249.000 … Home Ultimate Rp1.699.000).
- Bundles: `proposed` (Anak Kos Rp339.000, Rumah Nyaman Rp319.000, Keluarga Sehat Rp539.000, Furniture Lengkap Rp649.000, Pindahan Studio Rp569.000).
- Corporate volume prices: `proposed`; routine contracts use custom quotations.
- Savings are shown only when **every** component price is approved, computed as Σ(approved individual prices) − package price, and only if positive. Furniture Lengkap shows none because it is built on a draft karpet rate that the 2027 tariff did not adopt; recompose it before offering it.
- Subscription value compares against the approved single-visit price × visits.

## Profitability (price list 2026-12-08 §16)
- Net Revenue = service + transport charges + surcharges − discounts − refunds (tax excluded).
- Total HPP = Σ direct costs (compensation, transport, fuel, parking, toll, materials, depreciation, payment fees, other).
- Contribution margin = (Net Revenue − HPP) / Net Revenue; undefined (null) when revenue ≤ 0.
- Minimum selling price solves P ≥ F / (1 − v − m) where F = fixed costs, v = proportional costs (percentage commission, payment fee %), m = 40% target; rounded **up** to Rp5.000. Returns null when v + m ≥ 100%.
- Maximum discount = max(0, revenue before discount − minimum selling price).
- Automatic discounts that push margin below 40% are blocked and flagged for owner approval.
- Compensation is always an input; the engine never lowers employee pay to protect margin.
- Planning allocation 40/45/10/5 is an assumption for what-if analysis only, not an agreement.

## What customers never see
HPP, compensation, margins, proposed prices, internal notes.
