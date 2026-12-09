# Booking confirmation: DP 50%, HPP and margin gate

Migration: `supabase/migrations/20261209120000_booking_confirmation_finance.sql`
Code: `src/server/admin/confirmation.ts` (rules), `src/server/admin/booking-finance.ts` (storage),
`changeBookingStatus()` in `src/server/admin/bookings.ts` (gate), `BookingFinancePanel` (admin UI).

## What changes

| Before | After |
|---|---|
| "Dikonfirmasi" needs only a visit date | It also needs the agreed total, a verified DP of at least 50% of it, complete HPP, and a margin of at least 40% (or an owner approval) |
| One price: the website estimate | `estimated_total` stays the website's first estimate. `agreed_total` is the final price agreed with the customer, in whole IDR |
| DP lives only in WhatsApp chats | `down_payment_amount`, `down_payment_verified_by`, `down_payment_verified_at` |
| — | `booking_costs` (HPP incl. agreed team pay) and `booking_margin_approvals` (owner, reason, the exact total and HPP approved) |

If a condition is missing, the status stays as it was and the admin sees which condition failed and by how much.
For example: "DP Rp90.000 kurang dari 50% total akhir. Minimal Rp100.000, kurang Rp10.000."
The status change, its history row and the audit entry are written in a single transaction.
HPP, pay and margins are visible to owner and admin only. They never reach customer pages or public APIs.

The agreed total, DP and HPP lock once a booking is confirmed. To correct them, cancel the booking with a reason, reopen it, and confirm it again.

## Safety for existing data

- Additive only: 7 nullable columns on `bookings` and 2 new tables. No existing value is rewritten.
- Bookings that are already `confirmed`/`assigned`/`in_progress`/`completed` are not re-checked. The gate runs only on a new move to `confirmed`.
- Old pending bookings simply show "Isi total akhir…" in the admin panel until someone fills them in.

## Order of deployment

1. **Apply the migration first.** The new code reads the new columns, so the admin booking pages fail until the migration exists.
   The old code ignores the new columns, so applying the migration before the deploy is safe.
2. Then merge/deploy the code.

> If the Supabase GitHub integration has *Deploy to production* enabled, merging to `main` applies the migration automatically.
> Check this in Supabase → Project Settings → Integrations → GitHub before merging.

## Test on staging (never on production data)

1. Create a Supabase branch or a separate staging project. Apply all files in `supabase/migrations` in order.
2. Point a Vercel Preview at it (`DATABASE_URL` for the Preview environment only).
3. Create a booking with synthetic data, for example name "Uji Staging" and phone 081200000001.
4. In `/admin/bookings/<ref>`:
   - Try "Dikonfirmasi" right away: it is refused with "Isi total akhir…".
   - Set the total to Rp200.000 and the DP to Rp90.000: refused, "kurang Rp10.000".
   - Set the DP to Rp100.000 and the HPP to 2 workers × Rp40.000 plus Rp60.000 transport (margin 30%): refused, "Perlu persetujuan owner".
   - Approve the margin as owner with a reason, then confirm: it succeeds.
5. Check `audit_logs` for `booking.agreed_total`, `booking.down_payment`, `booking.costs`, `booking.margin_approval` and `booking.status` (with `after.confirmation`).

Automated: `npm test` runs the same scenarios against PGlite with every migration applied (`tests/integration/admin.test.ts`).

## Rollback

**Code only (recommended):** redeploy the previous production deployment in Vercel (Deployments → previous → Promote).
The migration can stay; the old code ignores the new columns and tables.

**Schema as well** (only after the code rollback, and only if nobody needs the data recorded since):

```sql
begin;
-- Optional: keep a copy first, in a schema the Supabase API does not expose
create schema if not exists private;
revoke all on schema private from public;
create table private.backup_booking_costs as select * from booking_costs;
create table private.backup_booking_margin_approvals as select * from booking_margin_approvals;
create table private.backup_booking_finance as
  select id, agreed_total, agreed_total_set_by, agreed_total_set_at,
         down_payment_amount, down_payment_verified_by, down_payment_verified_at, confirmed_at
    from bookings where agreed_total is not null or down_payment_amount is not null or confirmed_at is not null;

drop table booking_margin_approvals;
drop table booking_costs;
alter table bookings
  drop constraint bookings_agreed_total_audit,
  drop constraint bookings_down_payment_audit,
  drop column agreed_total, drop column agreed_total_set_by, drop column agreed_total_set_at,
  drop column down_payment_amount, drop column down_payment_verified_by, drop column down_payment_verified_at,
  drop column confirmed_at;
commit;
```

Audit log entries stay; they are append-only history.
