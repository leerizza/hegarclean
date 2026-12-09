-- Booking confirmation: agreed total, verified 50% down payment, private HPP
-- and owner approval for margins below target.
--
-- Additive and safe for existing rows: every new bookings column is nullable,
-- existing statuses and estimates are untouched. `estimated_total` stays the
-- website's initial estimate; `agreed_total` is the price agreed with the
-- customer. A booking can only move to "confirmed" once the app has checked
-- schedule, agreed total, down payment and margin (src/server/admin/confirmation.ts).
--
-- HPP, compensation and margins are internal: same access model as before
-- (website server only; RLS on, no policies, Supabase API roles revoked).
-- Rollback: see docs/DEPLOY_BOOKING_CONFIRMATION.md.

alter table bookings
  add column agreed_total bigint check (agreed_total > 0),
  add column agreed_total_set_by text,                 -- staff_members.id
  add column agreed_total_set_at timestamptz,
  add column down_payment_amount bigint check (down_payment_amount > 0),
  add column down_payment_verified_by text,            -- staff_members.id
  add column down_payment_verified_at timestamptz,
  add column confirmed_at timestamptz;

alter table bookings
  add constraint bookings_agreed_total_audit check (
    (agreed_total is null) = (agreed_total_set_by is null) and (agreed_total is null) = (agreed_total_set_at is null)
  ),
  add constraint bookings_down_payment_audit check (
    (down_payment_amount is null) = (down_payment_verified_by is null)
    and (down_payment_amount is null) = (down_payment_verified_at is null)
  );

-- Direct costs for one booking (master spec §9). One row per booking, replaced on edit.
create table booking_costs (
  booking_id uuid primary key references bookings(id) on delete cascade,
  -- CompensationModel from src/lib/pricing/profitability.ts, as agreed with the team for this job.
  compensation jsonb not null,
  transport bigint not null default 0 check (transport >= 0),
  fuel bigint not null default 0 check (fuel >= 0),
  parking bigint not null default 0 check (parking >= 0),
  toll bigint not null default 0 check (toll >= 0),
  materials bigint not null default 0 check (materials >= 0),
  equipment_depreciation bigint not null default 0 check (equipment_depreciation >= 0),
  payment_fee_bps integer not null default 0 check (payment_fee_bps between 0 and 10000),
  payment_fee_fixed bigint not null default 0 check (payment_fee_fixed >= 0),
  other bigint not null default 0 check (other >= 0),
  updated_by text not null,                            -- staff_members.id
  updated_at timestamptz not null default now()
);

-- Owner approval of a margin below target. It is valid only for the exact
-- agreed total and HPP it was given for; any later change needs a new approval.
create table booking_margin_approvals (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  approved_by text not null,                           -- staff_members.id (owner)
  reason text not null check (char_length(reason) between 5 and 1000),
  agreed_total bigint not null check (agreed_total > 0),
  total_hpp bigint not null check (total_hpp >= 0),
  margin_bps integer,
  target_margin_bps integer not null,
  approved_at timestamptz not null default now()
);
create index booking_margin_approvals_booking_idx on booking_margin_approvals (booking_id, approved_at desc);

alter table booking_costs enable row level security;
alter table booking_margin_approvals enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on booking_costs, booking_margin_approvals from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
    end if;
  end loop;
end
$$;
