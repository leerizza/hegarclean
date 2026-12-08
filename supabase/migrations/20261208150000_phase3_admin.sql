-- Phase 3 (step 1): admin dashboard — staff accounts, roles, lead stage history.
--
-- Login uses Supabase Auth (email + password). A Supabase Auth user can use the
-- dashboard only when an ACTIVE row in staff_members has the same e-mail. The
-- auth user id is linked on first login and checked on every later request.
--
-- Same access model as Phase 2: the website server (DATABASE_URL) is the only
-- reader/writer; RLS on, no policies, Supabase API roles revoked.

create type staff_role as enum ('owner', 'admin', 'staff');

create table staff_members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name text not null check (char_length(name) between 1 and 120),
  role staff_role not null,
  active boolean not null default true,
  auth_user_id uuid unique,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger staff_members_updated_at before update on staff_members for each row execute function set_updated_at();

create table lead_stage_history (
  id bigint generated always as identity primary key,
  lead_id uuid not null references leads(id) on delete cascade,
  from_stage lead_stage,
  to_stage lead_stage not null,
  changed_by text not null,                  -- staff_members.id
  reason text check (char_length(reason) <= 1000),
  changed_at timestamptz not null default now()
);
create index lead_stage_history_lead_idx on lead_stage_history (lead_id, changed_at);

-- Admin list filters and search.
create index bookings_scheduled_date_idx on bookings (scheduled_date);
create index bookings_phone_idx on bookings (phone_e164);
create index leads_phone_idx on leads (phone_e164);

alter table staff_members enable row level security;
alter table lead_stage_history enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on staff_members, lead_stage_history from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
    end if;
  end loop;
end
$$;
