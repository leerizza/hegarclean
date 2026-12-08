-- Phase 2: booking requests, corporate quotation leads, customers, audit log.
--
-- Access model: the website server connects with the database owner role
-- (DATABASE_URL) and is the only reader/writer. Row Level Security is enabled
-- with NO policies, so Supabase's public API roles (anon, authenticated) can
-- read or write nothing, even with the anon key.
--
-- Money is integer Rupiah (bigint). Quantities allow one decimal (m², meter, kg).

create type booking_status as enum (
  'draft', 'pending_confirmation', 'quotation_sent', 'confirmed',
  'assigned', 'in_progress', 'completed', 'cancelled'
);

create type lead_stage as enum (
  'new', 'contacted', 'responded', 'qualified', 'quotation_sent',
  'negotiation', 'booked', 'completed', 'lost'
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone_e164 text unique check (phone_e164 ~ '^62[0-9]{8,13}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  customer_type text not null default 'individual' check (customer_type in ('individual', 'corporate')),
  segment text not null default 'new_lead' check (segment in (
    'new_lead', 'qualified_lead', 'existing_customer', 'repeat_customer',
    'dormant_customer', 'corporate_customer', 'lost_lead'
  )),
  marketing_consent boolean not null default false,
  consent_updated_at timestamptz,
  acquisition jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^HC-[0-9]{6}-[A-Z2-9]{4}$'),
  customer_id uuid references customers(id) on delete set null,
  status booking_status not null default 'pending_confirmation',
  -- Contact details as submitted (snapshot; the customer record may change later).
  customer_name text check (char_length(customer_name) <= 120),
  phone_e164 text check (phone_e164 ~ '^62[0-9]{8,13}$'),
  area text check (char_length(area) <= 80),
  address text check (char_length(address) <= 300),
  scheduled_date date,
  scheduled_time time,
  -- Server-computed estimate. Never taken from the client.
  service_subtotal bigint not null check (service_subtotal >= 0),
  discount bigint not null default 0 check (discount >= 0),
  surcharge_total bigint not null default 0 check (surcharge_total >= 0),
  transport_status text not null check (transport_status in ('free', 'fee', 'quote', 'unverified')),
  transport_fee bigint check (transport_fee >= 0),
  estimated_total bigint not null check (estimated_total >= 0),
  minimum_order_category text,
  minimum_order_required bigint not null check (minimum_order_required >= 0),
  pricing_snapshot jsonb not null,           -- rule ids/amounts in force when quoted
  acquisition jsonb,                         -- utm_* first touch
  ip_hash text,                              -- salted SHA-256, for rate limiting only
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_created_at_idx on bookings (created_at desc);
create index bookings_status_idx on bookings (status);
create index bookings_ip_hash_created_idx on bookings (ip_hash, created_at);
create index bookings_customer_idx on bookings (customer_id);

create table booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  position smallint not null,
  service_id text not null,
  price_item_id text not null,
  service_name text not null,                -- snapshot
  label text not null,                       -- snapshot
  unit text,                                 -- snapshot
  quantity numeric(10, 1) not null check (quantity > 0),
  unit_price bigint not null check (unit_price >= 0),
  line_total bigint not null check (line_total >= 0),
  unique (booking_id, position)
);

create table booking_status_history (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  from_status booking_status,
  to_status booking_status not null,
  changed_by text not null,                  -- 'website' or a user id (Phase 3)
  reason text,
  changed_at timestamptz not null default now()
);
create index booking_status_history_booking_idx on booking_status_history (booking_id, changed_at);

create table leads (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^HQ-[0-9]{6}-[A-Z2-9]{4}$'),
  kind text not null default 'corporate_quotation' check (kind in ('corporate_quotation')),
  stage lead_stage not null default 'new',
  customer_id uuid references customers(id) on delete set null,
  company_name text not null check (char_length(company_name) between 1 and 160),
  pic_name text not null check (char_length(pic_name) between 1 and 120),
  phone_e164 text not null check (phone_e164 ~ '^62[0-9]{8,13}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  business_category text not null,
  property_location text not null check (char_length(property_location) <= 200),
  requested_services text[] not null check (cardinality(requested_services) between 1 and 20),
  estimated_quantity text check (char_length(estimated_quantity) <= 200),
  frequency text check (char_length(frequency) <= 80),
  preferred_schedule text check (char_length(preferred_schedule) <= 200),
  notes text check (char_length(notes) <= 2000),
  acquisition jsonb,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_created_at_idx on leads (created_at desc);
create index leads_stage_idx on leads (stage);
create index leads_ip_hash_created_idx on leads (ip_hash, created_at);

create table audit_logs (
  id bigint generated always as identity primary key,
  actor text not null,
  action text not null,
  entity text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  reason text,
  margin_impact_bps integer,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on audit_logs (entity, entity_id, created_at);

-- Keep updated_at current.
create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger customers_updated_at before update on customers for each row execute function set_updated_at();
create trigger bookings_updated_at before update on bookings for each row execute function set_updated_at();
create trigger leads_updated_at before update on leads for each row execute function set_updated_at();

-- Lock down: RLS on, no policies; revoke Supabase API roles where they exist.
alter table customers enable row level security;
alter table bookings enable row level security;
alter table booking_items enable row level security;
alter table booking_status_history enable row level security;
alter table leads enable row level security;
alter table audit_logs enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on all tables in schema public from %I', r);
      execute format('revoke all on all sequences in schema public from %I', r);
      execute format('revoke execute on function set_updated_at() from %I', r);
    end if;
  end loop;
end
$$;
