-- Phase 3 (step 2a): field team, time off, job assignment and schedule.
--
-- Additive and safe for existing rows: new tables plus one nullable bookings
-- column. Field workers (employees) are separate from dashboard accounts
-- (staff_members): most field workers never log in. A worker may be linked to
-- a staff account later.
--
-- Double booking is prevented by the database: an exclusion constraint stops
-- two active assignments of the same worker from overlapping in time. Each
-- slot runs from the visit start to start + job duration + travel buffer.
--
-- Same access model as before: the website server (DATABASE_URL) is the only
-- reader/writer; RLS on, no policies, Supabase API roles revoked.
-- Rollback: see docs/DEPLOY_TEAM_SCHEDULE.md.

create extension if not exists btree_gist;

create table employees (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone_e164 text check (phone_e164 ~ '^62[0-9]{8,13}$'),
  -- Service categories this worker can handle (src/data/catalog.ts categories).
  skills text[] not null default '{}'
    check (skills <@ array['furniture', 'vehicle', 'residential', 'specialized', 'commercial', 'recurring']::text[]),
  active boolean not null default true,
  staff_member_id uuid unique references staff_members(id) on delete set null,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger employees_updated_at before update on employees for each row execute function set_updated_at();

-- Leave, sick days, days off. Dates are Asia/Jakarta calendar days, inclusive.
create table employee_time_off (
  id bigint generated always as identity primary key,
  employee_id uuid not null references employees(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text check (char_length(reason) <= 200),
  created_by text not null,                    -- staff_members.id
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index employee_time_off_employee_idx on employee_time_off (employee_id, end_date);

-- Expected job length, set by the admin when assigning the team.
alter table bookings add column duration_minutes integer check (duration_minutes between 30 and 720);

create table booking_assignments (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  employee_id uuid not null references employees(id),
  is_lead boolean not null default false,
  slot tstzrange not null check (not isempty(slot) and lower_inc(slot) and not upper_inc(slot)),
  assigned_by text not null,                   -- staff_members.id
  assigned_at timestamptz not null default now(),
  released_at timestamptz,
  released_by text,                            -- staff_members.id
  release_reason text check (char_length(release_reason) <= 200),
  check ((released_at is null) = (released_by is null)),
  constraint booking_assignments_no_overlap exclude using gist (employee_id with =, slot with &&) where (released_at is null)
);
create unique index booking_assignments_active_uniq on booking_assignments (booking_id, employee_id) where released_at is null;
create index booking_assignments_booking_idx on booking_assignments (booking_id) where released_at is null;

alter table employees enable row level security;
alter table employee_time_off enable row level security;
alter table booking_assignments enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on employees, employee_time_off, booking_assignments from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
    end if;
  end loop;
end
$$;
