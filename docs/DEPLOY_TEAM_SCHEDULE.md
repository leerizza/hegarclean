# Team & schedule (Phase 3, step 2a)

Migration: `supabase/migrations/20261210090000_phase3_team_schedule.sql`
Code: `src/server/admin/team.ts` (workers, time off), `src/server/admin/assignments.ts` (assignment, schedule),
`src/server/admin/scheduling.ts` (pure helpers), `rescheduleBooking()` / `changeBookingStatus()` in `src/server/admin/bookings.ts`,
pages `/admin/tim` and `/admin/jadwal`, `BookingTeamPanel` on the booking detail page.
Settings: `schedulingPolicy` in `src/config/rules.ts`.

## What changes

| Before | After |
|---|---|
| Field workers are not recorded | `employees`: name, WhatsApp, skills (service categories), active flag, optional link to a dashboard account |
| Leave and days off are tracked outside the system | `employee_time_off`: date range plus reason. A worker on leave cannot be assigned on those dates |
| "Petugas ditugaskan" is only a status | `booking_assignments`: who works the job, who leads, and the time slot. The status moves to "Petugas ditugaskan" when the first worker is saved and back to "Dikonfirmasi" when the last one is removed |
| No calendar | `/admin/jadwal`: a weekly view (Monday to Sunday), filterable per worker |
| — | Job length per booking (`bookings.duration_minutes`), default 3 hours |

**No double bookings.** A worker is blocked from the visit start until start + job length + **60 minutes travel**.
An overlapping assignment is refused with a message that names the clashing booking.
The database also has an exclusion constraint, so two admins saving at the same moment cannot both win.

**The team follows the booking.**
- Cancelling a booking releases its team. The released rows stay as history.
- Changing the visit date or time moves the team with it. The move is refused when a worker is on leave or busy at the new time.
- Bookings that are confirmed, assigned or in progress get a separate "Pindah jadwal" form. The reason is required.

**Who can do what.** Owner and admin manage workers and assign them (`manage_team`).
The "staff" role can only view the schedule.
Nothing is sent to workers automatically: the admin opens a ready-made job message in WhatsApp.

**For the owner to confirm:** the 60-minute travel buffer, the 3-hour default, and working hours 08:00–17:00.
Jobs outside working hours get a warning, not a block. All of these live in `schedulingPolicy`.

## Safety for existing data

- Additive only: 3 new tables and 1 nullable column on `bookings`. No existing value is rewritten.
- Bookings that are already "Petugas ditugaskan" have no team rows. They show an empty team until someone picks workers.
- New tables use the same lockdown as before: RLS on, no policies, `anon`/`authenticated` revoked. Only the website server (`DATABASE_URL`) reads them.
- Needs the `btree_gist` extension, which is available on Supabase. The migration enables it.

## Order of deployment

1. **Apply the migration first** (SQL Editor, as with 20261209120000). The new admin pages read the new tables and fail without them.
   The current production code ignores the new tables, so applying the migration first is safe.
2. Check it:
   ```sql
   select tablename, rowsecurity from pg_tables where tablename in ('employees','employee_time_off','booking_assignments');
   select extname from pg_extension where extname = 'btree_gist';
   ```
3. Then merge and deploy the code.

## Smoke test after deploy (synthetic "TES" data)

1. `/admin/tim`: add 2 workers, "TES Petugas A" and "TES Petugas B". Give A the skill *Cuci furnitur*.
2. Give B a day off tomorrow.
3. Take a TES booking for tomorrow at 09:00 that has passed the DP gate ("Dikonfirmasi"). Open **Tim & jadwal**:
   - B is marked as on leave and cannot be saved.
   - Save A as lead with a 3-hour job. The status becomes "Petugas ditugaskan".
4. Take a second TES booking for tomorrow at 12:30 and try A. It is refused, because 09:00 + 3 h + 60 min travel = 13:00.
5. `/admin/jadwal`: both bookings appear in tomorrow's column. The "A" filter shows only the first one.
6. Cancel the first booking. A becomes free again, and the second booking can now take A.
7. Check `audit_logs` for `booking.team`, `booking.reschedule` and `employee.*` entries.
8. Delete the TES rows afterwards, together with the other TES rows still pending.

Automated: `npm test` runs these scenarios against PGlite with every migration applied (`tests/integration/team.test.ts`, `tests/unit/scheduling.test.ts`).

## Rollback

**Code only (recommended):** redeploy the previous production deployment in Vercel (Deployments → previous → Promote).
The migration can stay, because the old code ignores the new tables and column.
Bookings that the new code moved to "Petugas ditugaskan" keep that status, which the old code already knows.

**Schema as well** (only after the code rollback, and only if nobody needs the data recorded since):

```sql
begin;
create schema if not exists private;
revoke all on schema private from public;
create table private.backup_employees as select * from employees;
create table private.backup_employee_time_off as select * from employee_time_off;
create table private.backup_booking_assignments as select * from booking_assignments;
create table private.backup_booking_duration as select id, duration_minutes from bookings where duration_minutes is not null;

drop table booking_assignments;
drop table employee_time_off;
drop table employees;
alter table bookings drop column duration_minutes;
commit;
```

The `btree_gist` extension can stay. Audit log entries also stay, because they are append-only history.
