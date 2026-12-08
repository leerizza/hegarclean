/**
 * Persistence for public submissions. Every write happens in one transaction;
 * references are unique in the database and regenerated on collision.
 */
import type { Quote } from "@/lib/pricing/quote";
import { generateReference } from "@/lib/whatsapp";
import { isUniqueViolation, type Db } from "./db-types";
import type { BookingRequest, QuotationRequest } from "./validation";

const MAX_REFERENCE_ATTEMPTS = 5;

async function withUniqueReference<T>(
  prefix: "HC" | "HQ",
  constraint: string,
  now: Date,
  random: () => number,
  insert: (reference: string) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const reference = generateReference(prefix, now, random);
    try {
      return await insert(reference);
    } catch (err) {
      if (isUniqueViolation(err, constraint) && attempt < MAX_REFERENCE_ATTEMPTS) continue;
      throw err;
    }
  }
}

/** Find or create a customer by phone. Never overwrites an existing record from public input. */
async function attachCustomer(
  tx: Db,
  c: { name?: string; phone?: string; type: "individual" | "corporate"; acquisition?: object },
): Promise<string | null> {
  if (!c.phone) return null;
  const rows = await tx.query<{ id: string }>(
    `insert into customers (name, phone_e164, customer_type, segment, acquisition)
     values ($1, $2, $3, $4, $5::jsonb)
     on conflict (phone_e164) do update set phone_e164 = customers.phone_e164
     returning id`,
    [c.name ?? "Pelanggan", c.phone, c.type, c.type === "corporate" ? "corporate_customer" : "new_lead", JSON.stringify(c.acquisition ?? null)],
  );
  return rows[0]?.id ?? null;
}

export interface CreateBookingInput {
  request: BookingRequest;
  quote: Quote;
  pricingSnapshot: object;
  ipHash: string | null;
}

export async function createBooking(
  db: Db,
  input: CreateBookingInput,
  opts: { now?: Date; random?: () => number } = {},
): Promise<{ id: string; reference: string }> {
  const now = opts.now ?? new Date();
  const random = opts.random ?? Math.random;
  const { request: r, quote: q } = input;

  return withUniqueReference("HC", "bookings_reference_key", now, random, (reference) =>
    db.transaction(async (tx) => {
      const customerId = await attachCustomer(tx, {
        name: r.customer.name,
        phone: r.customer.phone,
        type: "individual",
        acquisition: r.attribution,
      });
      const [booking] = await tx.query<{ id: string }>(
        `insert into bookings (
           reference, customer_id, customer_name, phone_e164, area, address, scheduled_date, scheduled_time,
           service_subtotal, discount, surcharge_total, transport_status, transport_fee, estimated_total,
           minimum_order_category, minimum_order_required, pricing_snapshot, acquisition, ip_hash
         ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18::jsonb,$19)
         returning id`,
        [
          reference,
          customerId,
          r.customer.name ?? null,
          r.customer.phone ?? null,
          r.customer.area ?? null,
          r.customer.address ?? null,
          r.schedule.date ?? null,
          r.schedule.time ?? null,
          q.serviceSubtotal,
          q.discount,
          q.surchargeTotal,
          q.transport.status,
          q.transport.fee,
          q.estimatedTotal,
          q.minimumOrder.category,
          q.minimumOrder.required,
          JSON.stringify(input.pricingSnapshot),
          JSON.stringify(r.attribution ?? null),
          input.ipHash,
        ],
      );
      const bookingId = booking!.id;
      for (const [i, l] of q.lines.entries()) {
        await tx.query(
          `insert into booking_items (booking_id, position, service_id, price_item_id, service_name, label, unit, quantity, unit_price, line_total)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [bookingId, i + 1, l.serviceId, l.priceItemId, l.serviceName, l.label, l.unit ?? null, l.quantity, l.unitPrice, l.lineTotal],
        );
      }
      await tx.query(
        `insert into booking_status_history (booking_id, from_status, to_status, changed_by, reason)
         values ($1, null, 'pending_confirmation', 'website', 'Permintaan dari kalkulator estimasi')`,
        [bookingId],
      );
      return { id: bookingId, reference };
    }),
  );
}

export async function createQuotationLead(
  db: Db,
  input: { request: QuotationRequest; ipHash: string | null },
  opts: { now?: Date; random?: () => number } = {},
): Promise<{ id: string; reference: string }> {
  const now = opts.now ?? new Date();
  const random = opts.random ?? Math.random;
  const r = input.request;
  return withUniqueReference("HQ", "leads_reference_key", now, random, (reference) =>
    db.transaction(async (tx) => {
      const customerId = await attachCustomer(tx, { name: r.picName, phone: r.phone, type: "corporate", acquisition: r.attribution });
      const [lead] = await tx.query<{ id: string }>(
        `insert into leads (
           reference, customer_id, company_name, pic_name, phone_e164, email, business_category, property_location,
           requested_services, estimated_quantity, frequency, preferred_schedule, notes, acquisition, ip_hash
         ) values ($1,$2,$3,$4,$5,$6,$7,$8,
                   array(select jsonb_array_elements_text($9::jsonb)),
                   $10,$11,$12,$13,$14::jsonb,$15)
         returning id`,
        [
          reference,
          customerId,
          r.companyName,
          r.picName,
          r.phone,
          r.email ?? null,
          r.businessCategory,
          r.propertyLocation,
          JSON.stringify(r.requestedServices),
          r.estimatedQuantity ?? null,
          r.frequency ?? null,
          r.preferredSchedule ?? null,
          r.notes ?? null,
          JSON.stringify(r.attribution ?? null),
          input.ipHash,
        ],
      );
      return { id: lead!.id, reference };
    }),
  );
}

/** Submissions from the same (hashed) IP within the window. */
export async function recentSubmissionCount(
  db: Db,
  table: "bookings" | "leads",
  ipHash: string,
  windowMinutes: number,
): Promise<number> {
  const rows = await db.query<{ n: number | string }>(
    `select count(*)::int as n from ${table === "bookings" ? "bookings" : "leads"}
     where ip_hash = $1 and created_at > now() - make_interval(mins => $2)`,
    [ipHash, windowMinutes],
  );
  return Number(rows[0]?.n ?? 0);
}
