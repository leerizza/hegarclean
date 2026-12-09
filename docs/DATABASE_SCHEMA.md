# Database Schema

**Database:** Supabase Postgres, project `sgyvywejeppdfkrwgacw` (owner decision 2026-12-08).
**Migrations:** plain SQL in `supabase/migrations/` (Supabase CLI convention), applied in filename order. Tested on every CI run against PGlite (real Postgres compiled to WASM) in `frontend/tests/integration/`. Activation steps: `docs/DEPLOY_PHASE2.md`.

## Implemented (Phase 2 — `20261208120000_phase2_bookings_leads.sql`)

| Table | Purpose |
|---|---|
| `customers` | One row per normalised phone (`62…`, unique). Public submissions never overwrite an existing customer. |
| `bookings` | Booking requests from the calculator. Prices computed server-side; `pricing_snapshot` records rule ids and unit prices in force. Status starts at `pending_confirmation` — a request, not a reservation. |
| `bookings` (finance columns, 2026-12-09) | `estimated_total` = website estimate; `agreed_total` = final agreed price (integer IDR) with who/when; `down_payment_amount` + `down_payment_verified_by/at`; `confirmed_at`. See `DEPLOY_BOOKING_CONFIRMATION.md`. |
| `booking_costs` | Internal HPP per booking: agreed team compensation (JSON `CompensationModel`) and direct costs. Owner/admin only. |
| `booking_margin_approvals` | Owner approvals for margins below 40%, bound to the exact agreed total and HPP, with reason. |
| `booking_items` | Line snapshots (service name, label, unit, quantity, unit price, line total). |
| `booking_status_history` | Every status change (first entry written by `website`). |
| `leads` | Corporate quotation requests (`HQ-…`), stage pipeline `new → … → completed/lost`. |
| `audit_logs` | Sensitive changes and owner overrides (written from Phase 3). |

Access: RLS enabled on every table with **no policies**, and Supabase's `anon`/`authenticated` roles have all grants revoked, so the public Supabase API exposes nothing. Only the website server (owner connection via `DATABASE_URL`) reads and writes. Visitor IPs are stored only as salted SHA-256 hashes for rate limiting.

The design below (catalog/rules tables, employees, finance) remains the plan for Phases 3–4; the catalog stays in TypeScript until the admin Business Rules screen exists.

## Planned design (Phases 3–4)

## Conventions
- `id uuid primary key default gen_random_uuid()`; human references (`HC-261208-AB12`) are separate unique columns.
- Money: `bigint` Rupiah (`check (amount >= 0)`); percentages: `integer` basis points.
- `created_at`/`updated_at timestamptz not null default now()`; business dates in `Asia/Jakarta` are stored as `date` + `time` columns, instants as `timestamptz`.
- Soft status via enums; no hard deletes for financial rows.
- **Snapshots:** booking/quotation/invoice items copy label, unit, unit price and rule versions at creation. Changing a catalog price never alters history.
- Row-level access is enforced in the API layer by role; the public role has no table access.

## Core DDL (Phase 2)

```sql
create type approval_status as enum ('approved','proposed');
create type publish_status as enum ('published','draft');
create type pricing_model as enum ('fixed','per_unit','per_m2','per_meter','per_kg','per_hour','starting_at','quote');
create type booking_status as enum ('draft','pending_confirmation','quotation_sent','confirmed','assigned','in_progress','completed','cancelled');

create table service_categories (id text primary key, name text not null, description text not null);

create table services (
  id text primary key,                       -- stable slug-like id, e.g. 'cuci-sofa'
  path text not null unique,
  name text not null,
  category_id text not null references service_categories(id),
  status publish_status not null default 'draft',
  operational boolean not null default false,
  minimum_order_category text not null,
  content jsonb not null,                    -- summary, description[], inclusions, exclusions, faqs, seo
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table service_prices (
  id text primary key,
  service_id text not null references services(id),
  label text not null,
  model pricing_model not null,
  amount bigint not null check (amount > 0),
  unit text,
  approval approval_status not null default 'proposed',
  min_qty numeric(10,1),
  qty_decimals smallint not null default 0 check (qty_decimals between 0 and 2),
  hours numeric(4,1), workers smallint,
  add_on_of text[],
  effective_from date not null default current_date,
  effective_to date,
  created_at timestamptz not null default now()
);
create index on service_prices (service_id) where effective_to is null;

create table price_tiers (
  price_id text not null references service_prices(id),
  min_qty numeric(10,1) not null,
  amount bigint not null check (amount > 0),
  primary key (price_id, min_qty)
);

create table business_rules (            -- minimum orders, transport zones, surcharges, margin target…
  key text not null,
  version integer not null,
  value jsonb not null,
  approval approval_status not null,
  effective_from timestamptz not null,
  created_by uuid not null references users(id),
  primary key (key, version)
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone_e164 text not null unique,           -- normalised with normalizePhone()
  email text,
  customer_type text not null default 'individual' check (customer_type in ('individual','corporate')),
  segment text not null default 'new_lead',
  marketing_consent boolean not null default false,
  consent_updated_at timestamptz,
  acquisition jsonb,                         -- first-touch utm_*
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  label text, line text not null, area_slug text, lat double precision, lng double precision
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references customers(id),
  address_id uuid references addresses(id),
  status booking_status not null default 'pending_confirmation',
  scheduled_date date, scheduled_time time,
  service_subtotal bigint not null, discount bigint not null default 0,
  surcharge_total bigint not null default 0, transport_fee bigint,
  estimated_total bigint not null,
  minimum_order_required bigint not null,
  rules_snapshot jsonb not null,             -- rule keys+versions used for this quote
  acquisition jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  service_id text not null references services(id),
  price_id text not null references service_prices(id),
  label_snapshot text not null, unit_snapshot text,
  quantity numeric(10,1) not null check (quantity > 0),
  unit_price bigint not null, line_total bigint not null
);

create table booking_status_history (
  booking_id uuid not null references bookings(id),
  from_status booking_status, to_status booking_status not null,
  changed_by uuid references users(id), reason text,
  changed_at timestamptz not null default now()
);

create table audit_logs (
  id bigserial primary key,
  actor_id uuid references users(id),
  action text not null, entity text not null, entity_id text not null,
  before jsonb, after jsonb, reason text,
  margin_impact_bps integer,
  created_at timestamptz not null default now()
);
```

## Phase 3–5 entities (outline)

| Entity | Key columns / constraints |
|---|---|
| `users`, `roles` | e-mail unique; role ∈ owner/admin/staff; sessions via auth library tables |
| `employees`, `employee_skills`, `employee_availability` | link to `users`; skills → `service_categories`; availability as `tstzrange` |
| `booking_assignments` | `(booking_id, employee_id)` PK; `slot tstzrange`; **exclusion constraint** `exclude using gist (employee_id with =, slot with &&) where (status = 'confirmed')` prevents double booking |
| `operational_bases`, `service_areas` | areas with `verified boolean` |
| `packages`, `package_items`, `subscriptions`, `subscription_visits` | visits with status (scheduled/done/rescheduled/cancelled), `remaining_visits` derived |
| `quotations`, `quotation_items` | snapshot pricing; status; valid_until |
| `invoices`, `invoice_items`, `payments`, `refunds` | immutable after issue; `payments.amount` partials; outstanding = total − Σ payments + Σ refunds |
| `employee_compensation_rules` | model (percentage/fixed/hourly/daily/team) + params; `approval`; effective dates |
| `employee_payouts` | per booking/period; status |
| `operational_costs` | per booking (actual HPP lines) or general expense |
| `order_profitability` | `estimated_*` and `actual_*` columns; contribution profit/margin; computed by `profitability.ts` |
| `leads`, `follow_ups`, `campaigns`, `campaign_recipients`, `customer_consents` | stage enum; opt-out respected at query level |
| `blog_posts`, `portfolios`, `testimonials`, `seo_metadata` | status draft/published; testimonials require `consent_on_file` |

## Data protection
- Customer exports are never committed; CSV/XLSX imports processed in memory, rows validated, duplicates detected by `phone_e164`.
- Retention: leads without bookings purged/anonymised after 24 months (owner to confirm).
- Backups: provider point-in-time recovery + weekly `pg_dump` to private storage.

## Phase 3 — admin (migration `20261208150000_phase3_admin.sql`)
- `staff_members` (email unique lower-case, name, role `owner|admin|staff`, active, auth_user_id → Supabase Auth user, linked on first login, last_login_at)
- `lead_stage_history` (lead_id, from_stage, to_stage, changed_by = staff id, reason, changed_at)
- `booking_status_history.changed_by` = `'website'` or a staff id
- `audit_logs.actor` = staff id; actions `booking.status`, `lead.stage`, `staff.add`, `staff.update`
- Indexes for admin filters: bookings(scheduled_date), bookings(phone_e164), leads(phone_e164)

