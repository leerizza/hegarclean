import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import type { Db } from "@/server/db-types";
import { handleCreateBooking, handleCreateQuotation, RATE_LIMITS } from "@/server/handlers";
import { getBookingDetail } from "@/server/admin/bookings";
import { createTestDb } from "./pglite-db";

const NOW = new Date("2026-12-08T03:00:00Z"); // 10:00 WIB
/** Synthetic contact: stored requests always carry a WhatsApp number. */
const contact = { name: "Uji Sintetis", phone: "081200000001" };
const sofa = (quantity: number) => ({ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity });

let db: Db;
let pg: PGlite;
beforeEach(async () => {
  ({ db, pg } = await createTestDb());
});

const ctx = (over: Partial<Parameters<typeof handleCreateBooking>[1]> = {}) => ({ db, ipHash: "ip-a", now: NOW, ...over });

describe("migration", () => {
  it("enables row level security on every table", async () => {
    const rows = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`,
    );
    expect(rows.map((r) => r.relname)).toEqual([
      "audit_logs",
      "booking_assignments",
      "booking_costs",
      "booking_items",
      "booking_margin_approvals",
      "booking_status_history",
      "bookings",
      "customers",
      "employee_time_off",
      "employees",
      "lead_stage_history",
      "leads",
      "staff_members",
    ]);
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });

  it("enforces money, phone and reference constraints", async () => {
    await expect(db.query(`insert into customers (name, phone_e164) values ('x', '0812345')`)).rejects.toThrow();
    await expect(
      db.query(
        `insert into bookings (reference, service_subtotal, transport_status, estimated_total, minimum_order_required, pricing_snapshot)
         values ('bad', 1, 'free', 1, 0, '{}')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.query(
        `insert into bookings (reference, service_subtotal, transport_status, estimated_total, minimum_order_required, pricing_snapshot)
         values ('HC-261208-ABCD', -1, 'free', 1, 0, '{}')`,
      ),
    ).rejects.toThrow();
  });
});

describe("POST /api/bookings", () => {
  it("stores a booking with server-computed prices and item snapshots", async () => {
    const res = await handleCreateBooking(
      {
        lines: [{ ...sofa(2), unitPrice: 1, lineTotal: 1 }, { serviceId: "cuci-kasur", priceItemId: "bantal", quantity: 2 }],
        customer: { name: "Rina", phone: "0812-3456-7890", area: "Cimahi", address: "Jl. Contoh 1" },
        schedule: { date: "2026-12-12", time: "09:00" },
        attribution: { utm_source: "instagram", utm_campaign: "desember" },
        estimatedTotal: 1,
      },
      ctx(),
    );
    expect(res.status).toBe(201);
    expect(res.body.reference).toMatch(/^HC-261208-[A-HJ-NP-Z2-9]{4}$/);
    expect(res.body.estimatedTotal).toBe(2 * 95_000 + 2 * 19_000);

    const [b] = await db.query<Record<string, unknown>>(`select * from bookings`);
    expect(b).toMatchObject({
      reference: res.body.reference,
      status: "pending_confirmation",
      customer_name: "Rina",
      phone_e164: "6281234567890",
      area: "Cimahi",
      transport_status: "unverified",
      ip_hash: "ip-a",
    });
    expect(Number(b!.estimated_total)).toBe(228_000);
    expect(Number(b!.minimum_order_required)).toBe(150_000);
    expect(b!.acquisition).toEqual({ utm_source: "instagram", utm_campaign: "desember" });
    expect((b!.pricing_snapshot as { lines: unknown[] }).lines).toEqual([
      { priceItemId: "sofa-standard", unitPrice: 95_000 },
      { priceItemId: "bantal", unitPrice: 19_000 },
    ]);

    const items = await db.query<{ label: string; unit_price: number; line_total: number; position: number }>(
      `select label, unit_price::int, line_total::int, position from booking_items order by position`,
    );
    expect(items).toEqual([
      { label: "Sofa standar", unit_price: 95_000, line_total: 190_000, position: 1 },
      { label: "Bantal", unit_price: 19_000, line_total: 38_000, position: 2 },
    ]);
    const history = await db.query(`select to_status, changed_by from booking_status_history`);
    expect(history).toEqual([{ to_status: "pending_confirmation", changed_by: "website" }]);
  });

  it("stores a carpet with its exact size and the 2027 tariff, ignoring client prices", async () => {
    const carpet = { serviceId: "cuci-karpet", priceItemId: "karpet-dua-sisi", quantity: 1, dimensions: { length: 1.5, width: 2.5 } };
    const res = await handleCreateBooking({ lines: [{ ...carpet, unitPrice: 1, sides: 1 }], customer: contact }, ctx());
    expect(res.status).toBe(201);
    expect(res.body.estimatedTotal).toBe(240_000);
    const items = await db.query(
      `select price_item_id, label, unit, quantity::float8 as quantity, unit_price::int, line_total::int from booking_items`,
    );
    expect(items).toEqual([
      { price_item_id: "karpet-dua-sisi", label: "Karpet dua sisi, 1,5 × 2,5 m (3,75 m²)", unit: "lembar", quantity: 1, unit_price: 240_000, line_total: 240_000 },
    ]);
    const [b] = await db.query<{ pricing_snapshot: { lines: unknown[] } }>(`select pricing_snapshot from bookings`);
    expect(b!.pricing_snapshot.lines).toEqual([
      { priceItemId: "karpet-dua-sisi", unitPrice: 240_000, measured: { length: 1.5, width: 2.5, areaM2: 3.75, sides: 2, ratePerM2: 64_000 } },
    ]);
  });

  it("refuses the retired per-meter tariff and carpets without a valid size", async () => {
    for (const line of [
      { serviceId: "cuci-karpet", priceItemId: "karpet-meter", quantity: 10 },
      { serviceId: "cuci-karpet", priceItemId: "karpet-dua-sisi", quantity: 4 },
      { serviceId: "cuci-karpet", priceItemId: "karpet-dua-sisi", quantity: 1, dimensions: { length: "2", width: 2 } },
      { serviceId: "cuci-karpet", priceItemId: "karpet-dua-sisi", quantity: 1, dimensions: { length: -2, width: 2 } },
    ]) {
      expect((await handleCreateBooking({ lines: [line], customer: contact }, ctx())).status, JSON.stringify(line)).toBe(422);
    }
    expect(await db.query(`select 1 from bookings`)).toHaveLength(0);
  });

  it("leaves bookings stored with the old tariff untouched and readable in the admin", async () => {
    await db.query(
      `insert into bookings (reference, service_subtotal, transport_status, estimated_total, minimum_order_required, pricing_snapshot)
       values ('HC-261209-ABCD', 165000, 'unverified', 165000, 150000, '{"lines":[{"priceItemId":"karpet-meter","unitPrice":30000}]}')`,
    );
    await db.query(
      `insert into booking_items (booking_id, position, service_id, price_item_id, service_name, label, unit, quantity, unit_price, line_total)
       select id, 1, 'cuci-karpet', 'karpet-meter', 'Cuci Karpet', 'Karpet', 'meter', 5.5, 30000, 165000 from bookings`,
    );
    const detail = await getBookingDetail(db, "HC-261209-ABCD");
    expect(detail!.items).toEqual([
      { label: "Karpet", service_name: "Cuci Karpet", unit: "meter", quantity: 5.5, unit_price: 30_000, line_total: 165_000 },
    ]);
  });

  it("rejects orders below the minimum and stores nothing", async () => {
    const res = await handleCreateBooking({ lines: [sofa(1)], customer: contact }, ctx());
    expect(res.status).toBe(422);
    expect(res.body.errors).toContain("Minimal pemesanan belum terpenuhi");
    expect(await db.query(`select 1 from bookings`)).toHaveLength(0);
  });

  it("rejects proposed, rejected, orphan add-on and unknown items", async () => {
    for (const line of [
      { serviceId: "cuci-karpet", priceItemId: "karpet-standar-m2", quantity: 4 }, // draft revision
      { serviceId: "cuci-sofa", priceItemId: "sofa-kain", quantity: 3 },
      { serviceId: "cleaning-rumah", priceItemId: "tambah-1j", quantity: 1 }, // add-on without its base item
      { serviceId: "cuci-sofa", priceItemId: "x", quantity: 2 },
    ]) {
      expect((await handleCreateBooking({ lines: [line, sofa(2)], customer: contact }, ctx())).status, line.priceItemId).toBe(422);
    }
  });

  it("validates contact and schedule input", async () => {
    const bad = [
      { customer: { phone: "12345" } },
      { schedule: { date: "2026-12-07" } }, // yesterday in WIB
      { schedule: { date: "2027-06-01" } }, // > 90 days
      { schedule: { time: "25:00" } },
      { lines: [] },
    ];
    for (const extra of bad) {
      const res = await handleCreateBooking({ lines: [sofa(2)], customer: contact, ...extra }, ctx());
      expect(res.status, JSON.stringify(extra)).toBe(422);
    }
    expect((await handleCreateBooking({ lines: [sofa(2)], customer: contact, schedule: { date: "2026-12-08" } }, ctx())).status).toBe(201);
  });

  it("refuses to store a request without a valid WhatsApp number", async () => {
    for (const customer of [undefined, {}, { name: "Rina" }, { phone: "" }, { phone: "   " }]) {
      const res = await handleCreateBooking({ lines: [sofa(2)], ...(customer ? { customer } : {}) }, ctx());
      expect(res.status, JSON.stringify(customer)).toBe(422);
      expect(res.body.errors).toEqual(["Isi nomor WhatsApp supaya admin bisa membalas permintaan Anda"]);
    }
    // Landline and too-short numbers are not WhatsApp numbers.
    for (const phone of ["022-1234567", "0812", "+1 415 555 0100"]) {
      const res = await handleCreateBooking({ lines: [sofa(2)], customer: { phone } }, ctx());
      expect(res.status, phone).toBe(422);
      expect(res.body.errors).toEqual(["Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890"]);
    }
    expect(await db.query(`select 1 from bookings`)).toHaveLength(0);
    for (const phone of ["0812-0000-0001", "+62 812 0000 0001", "62812-0000-0001", "812 0000 0001"]) {
      const res = await handleCreateBooking({ lines: [sofa(2)], customer: { phone } }, ctx({ ipHash: phone }));
      expect(res.status, phone).toBe(201);
    }
    const phones = await db.query<{ phone_e164: string }>(`select distinct phone_e164 from bookings`);
    expect(phones).toEqual([{ phone_e164: "6281200000001" }]);
  });

  it("links repeat customers by phone without overwriting their record", async () => {
    await handleCreateBooking({ lines: [sofa(2)], customer: { name: "Rina", phone: "081234567890" } }, ctx());
    await handleCreateBooking({ lines: [sofa(2)], customer: { name: "Penipu", phone: "+62 812-3456-7890" } }, ctx());
    const customers = await db.query<{ name: string }>(`select name from customers`);
    expect(customers).toEqual([{ name: "Rina" }]);
    const linked = await db.query<{ n: number }>(`select count(distinct customer_id)::int as n from bookings`);
    expect(linked[0]!.n).toBe(1);
  });

  it("regenerates the reference on collision", async () => {
    const constant = () => 0; // always "AAAA"
    const first = await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx({ random: constant }));
    expect(first.body.reference).toBe("HC-261208-AAAA");
    let calls = 0;
    const collideOnce = () => (calls++ < 4 ? 0 : 0.5);
    const second = await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx({ random: collideOnce }));
    expect(second.status).toBe(201);
    expect(second.body.reference).not.toBe("HC-261208-AAAA");
    expect(await db.query(`select 1 from bookings`)).toHaveLength(2);
  });

  it("rate-limits by hashed IP", async () => {
    for (let i = 0; i < RATE_LIMITS.bookings.max; i++) {
      expect((await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx())).status).toBe(201);
    }
    expect((await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx())).status).toBe(429);
    expect((await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx({ ipHash: "ip-b" }))).status).toBe(201);
  });

  it("silently drops honeypot submissions", async () => {
    const res = await handleCreateBooking({ lines: [sofa(2)], customer: contact, website: "http://spam" }, ctx());
    expect(res.status).toBe(201);
    expect(await db.query(`select 1 from bookings`)).toHaveLength(0);
  });

  it("returns 503 without a database so the client can fall back to WhatsApp", async () => {
    expect((await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx({ db: null }))).status).toBe(503);
  });

  it("returns 503 and logs when the database fails", async () => {
    await pg.exec(`drop table booking_status_history`);
    const errors: unknown[] = [];
    const res = await handleCreateBooking({ lines: [sofa(2)], customer: contact }, ctx({ logError: (e) => errors.push(e) }));
    expect(res.status).toBe(503);
    expect(errors).toHaveLength(1);
    expect(await db.query(`select 1 from bookings`)).toHaveLength(0); // transaction rolled back
  });
});

describe("POST /api/quotations", () => {
  const valid = {
    companyName: "Villa Sejuk Lembang",
    picName: "Budi",
    phone: "0812 3456 7890",
    email: "budi@example.com",
    businessCategory: "Airbnb / villa",
    propertyLocation: "Lembang",
    requestedServices: ["Cuci Kasur & Spring Bed", "Cuci Sofa"],
    estimatedQuantity: "12 kasur, 4 sofa",
    frequency: "Bulanan",
  };

  it("stores a corporate lead", async () => {
    const res = await handleCreateQuotation(valid, ctx());
    expect(res.status).toBe(201);
    expect(res.body.reference).toMatch(/^HQ-261208-/);
    const [lead] = await db.query<Record<string, unknown>>(`select * from leads`);
    expect(lead).toMatchObject({
      stage: "new",
      company_name: "Villa Sejuk Lembang",
      phone_e164: "6281234567890",
      requested_services: ["Cuci Kasur & Spring Bed", "Cuci Sofa"],
      frequency: "Bulanan",
    });
    const [c] = await db.query(`select customer_type, segment from customers`);
    expect(c).toEqual({ customer_type: "corporate", segment: "corporate_customer" });
  });

  it("validates required fields", async () => {
    const res = await handleCreateQuotation({ ...valid, companyName: "", businessCategory: "Pabrik", requestedServices: [] }, ctx());
    expect(res.status).toBe(422);
    expect(res.body.errors).toEqual(expect.arrayContaining(["Nama perusahaan wajib diisi", "Pilih jenis usaha", "Pilih minimal satu layanan"]));
  });

  it("rate-limits leads", async () => {
    for (let i = 0; i < RATE_LIMITS.leads.max; i++) expect((await handleCreateQuotation(valid, ctx())).status).toBe(201);
    expect((await handleCreateQuotation(valid, ctx())).status).toBe(429);
  });
});

describe("combo discount", () => {
  it("stores the server-calculated combo discount", async () => {
    const res = await handleCreateBooking(
      {
        lines: [sofa(2), { serviceId: "cuci-kursi", priceItemId: "kursi-makan", quantity: 2 }],
        customer: { name: "Budi", phone: "081234567890", area: "Antapani", address: "" },
        schedule: { date: "", time: "" },
      },
      ctx(),
    );
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ serviceSubtotal: 280_000, discount: 28_000, estimatedTotal: 252_000 });
    const [row] = await db.query<{ discount: number; estimated_total: number; pricing_snapshot: { comboDiscount: { amount: number } } }>(
      `select discount, estimated_total, pricing_snapshot from bookings where reference = $1`,
      [res.body.reference],
    );
    expect(Number(row!.discount)).toBe(28_000);
    expect(Number(row!.estimated_total)).toBe(252_000);
    expect(row!.pricing_snapshot.comboDiscount.amount).toBe(28_000);
  });
});
