# Activating the admin dashboard (Phase 3, step 1)

Dashboard: `https://<domain>/admin`. Until these steps are done, `/admin` only shows
"Dashboard belum diaktifkan" and nothing else changes on the website.

## 1. Run the migration (once)

Supabase → SQL Editor → New query → paste
`supabase/migrations/20261208150000_phase3_admin.sql` → **Run**.

Check: Table Editor shows `staff_members` and `lead_stage_history` with "RLS enabled".

## 2. Turn off public sign-up

Supabase → Authentication → Sign In / Providers → **Allow new users to sign up: OFF**.
Staff accounts are created by the owner only (step 4). Email provider stays enabled.

## 3. Vercel environment variables (Production and Preview), then Redeploy

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://sgyvywejeppdfkrwgacw.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → **Publishable key** (`sb_publishable_…`). The legacy **anon** key also works. |

Both are public by design: they only allow signing in. Never put the `service_role` / secret key in Vercel.

## 4. First owner account

1. Supabase → SQL Editor:
   ```sql
   insert into staff_members (email, name, role) values ('owner@example.com', 'Nama Owner', 'owner');
   ```
   (e-mail in lower case)
2. Supabase → Authentication → Users → **Add user → Create new user** with the same e-mail and a strong password,
   tick **Auto Confirm User**.
3. Open `/admin/login` and sign in.

More staff: the owner adds them in **/admin/staff**, then creates their login in Supabase the same way (step 4.2).
Deactivating a staff member in /admin/staff blocks them immediately, even if their Supabase login still exists.

## Roles

| Role | Can |
|---|---|
| Owner | everything, including staff management |
| Admin | view and change booking status and lead stages |
| Staf | view only (job assignment comes in a later step) |

Every change is written to `booking_status_history` / `lead_stage_history` and `audit_logs`
(who, when, before/after, reason).

## Rollback

Remove the two `NEXT_PUBLIC_SUPABASE_*` variables and redeploy: `/admin` closes again.
The migration only adds tables; booking and lead data are not changed.
