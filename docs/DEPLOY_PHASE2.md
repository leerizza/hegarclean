# Activating Phase 2 (Supabase)

Supabase project: `sgyvywejeppdfkrwgacw` (confirmed by the owner as HegarClean's).

Until these steps are done, the website keeps working exactly as in Phase 1:
`/api/bookings` and `/api/quotations` answer 503 and visitors continue on WhatsApp.

## 1. Apply the migration (once)

Pick one:

- **SQL Editor (simplest):** Supabase dashboard → SQL Editor → New query → paste
  `supabase/migrations/20261208120000_phase2_bookings_leads.sql` → Run.
- **CLI:**
  ```bash
  npx supabase login
  npx supabase link --project-ref sgyvywejeppdfkrwgacw
  npx supabase db push
  ```
- **GitHub integration:** the Supabase GitHub app is already installed on the repo.
  If *Deploy to production* is enabled in Supabase → Project Settings → Integrations → GitHub,
  with Supabase directory `.`, merging to `main` applies `supabase/migrations` automatically.

Check: Table Editor shows `customers`, `bookings`, `booking_items`, `booking_status_history`, `leads`, `audit_logs`,
each with "RLS enabled" and no policies.

## 2. Vercel environment variables (Production and Preview)

| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase → Project Settings → Database → Connection string → **Transaction pooler** (port 6543), with the database password |
| `IP_HASH_SALT` | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

Redeploy after setting them. Never use the `NEXT_PUBLIC_` prefix for these.

## 3. Verify

0. Open `<deployment-url>/api/health` (logged in to Vercel if the preview is protected).
   `{"status":"ok"}` (200) means storage works. `{"status":"unavailable"}` (503) means a step is missing:
   the details are only in the server log. Vercel → Logs, search `[health]`; the `database` field names the step:
   | `database` | Meaning / fix |
   |---|---|
   | `not_configured` | `DATABASE_URL` is not in *this* deployment: add it for the right environment (Preview and/or Production), then **Redeploy**. Env changes never reach existing deployments. |
   | `invalid_url` | Placeholder `[YOUR-PASSWORD]` left in, or a password symbol (`@ # / ? %`) not URL-encoded. |
   | `connect_failed` | See `error` (e.g. `28P01` = wrong password) and `hint` (direct host `db.<ref>.supabase.co` does not work on Vercel; use the pooler, port 6543). |
   | `schema_missing` | Connected, but step 1 (migration) has not been run. |

   Production (`main`) gets the API only after PR #1 and PR #2 are merged; until then `/api/*` there answers 404/405.
1. On the preview, open `/harga`, add 2 sofa seats, send → the WhatsApp message shows a reference `HC-…`.
2. Supabase → Table Editor → `bookings` has the row with `status = pending_confirmation`.
3. Send `/request-quotation` → `leads` has an `HQ-…` row.

## Reading submissions before the admin dashboard (Phase 3)

Supabase → SQL Editor:
```sql
select reference, created_at at time zone 'Asia/Jakarta' as dibuat, customer_name, phone_e164, area,
       scheduled_date, scheduled_time, estimated_total
from bookings order by created_at desc limit 50;

select reference, created_at at time zone 'Asia/Jakarta' as dibuat, company_name, pic_name, phone_e164,
       business_category, property_location, requested_services, estimated_quantity, frequency
from leads order by created_at desc limit 50;
```

## Rollback
- Remove `DATABASE_URL` in Vercel and redeploy → the site falls back to WhatsApp-only.
- The migration only creates new tables; to remove it entirely:
  `drop table audit_logs, leads, booking_status_history, booking_items, bookings, customers cascade; drop type booking_status, lead_stage; drop function set_updated_at();`
  (deletes all stored submissions — export first).
