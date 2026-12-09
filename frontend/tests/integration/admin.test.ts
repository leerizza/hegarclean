import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/server/db-types";
import { handleCreateBooking, handleCreateQuotation } from "@/server/handlers";
import { approveLowMargin, getBookingFinance, recordDownPayment, saveBookingCosts, setAgreedTotal } from "@/server/admin/booking-finance";
import { changeBookingStatus, getBookingDetail, listBookings, phoneSearchDigits, WorkflowError } from "@/server/admin/bookings";
import { changeLeadStage, getLeadDetail, listLeads } from "@/server/admin/leads";
import { addStaff, resolveStaff, StaffError, updateStaff, type Staff } from "@/server/admin/staff";
import { can, nextBookingStatuses } from "@/server/admin/workflow";
import { createTestDb } from "./pglite-db";

const NOW = new Date("2026-12-08T03:00:00Z");
let db: Db;
let owner: Staff;
let admin: Staff;
let staff: Staff;

async function seedStaff(email: string, name: string, role: Staff["role"]): Promise<Staff> {
  const [row] = await db.query<{ id: string }>(`insert into staff_members (email, name, role) values ($1, $2, $3) returning id`, [email, name, role]);
  return { id: row!.id, email, name, role, active: true, lastLoginAt: null };
}

async function newBooking(name = "Rina", phone = "081234567890"): Promise<string> {
  const res = await handleCreateBooking(
    {
      lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }],
      customer: { name, phone, area: "Cimahi", address: "Jl. Contoh 1" },
      schedule: { date: "", time: "" },
    },
    { db, ipHash: null, now: NOW },
  );
  return res.body.reference as string;
}

/** Synthetic costs: 2 workers × Rp40.000 + Rp20.000 transport = Rp100.000 HPP. */
const costs = (over: Record<string, unknown> = {}) => ({
  compensation: { type: "fixed_per_job", amount: 40_000, workers: 2 },
  transport: 20_000,
  fuel: 0,
  parking: 0,
  toll: 0,
  materials: 0,
  equipmentDepreciation: 0,
  paymentFeeBps: 0,
  paymentFeeFixed: 0,
  other: 0,
  ...over,
});

/** Agreed total Rp200.000, DP Rp100.000, HPP Rp100.000 → margin 50%. */
async function readyToConfirm(ref: string, agreedTotal = 200_000, dp = 100_000) {
  await setAgreedTotal(db, admin, { reference: ref, agreedTotal });
  await recordDownPayment(db, admin, { reference: ref, amount: dp });
  await saveBookingCosts(db, admin, { reference: ref, costs: costs() });
}

const confirm = (ref: string, actor: Staff = admin) =>
  changeBookingStatus(db, actor, { reference: ref, to: "confirmed", expectedStatus: "pending_confirmation", scheduledDate: "2026-12-12", scheduledTime: "09:00" });

const statusOf = async (ref: string) => (await db.query<{ status: string }>(`select status from bookings where reference = $1`, [ref]))[0]!.status;

beforeEach(async () => {
  ({ db } = await createTestDb());
  owner = await seedStaff("owner@hegarclean.test", "Owner", "owner");
  admin = await seedStaff("admin@hegarclean.test", "Admin", "admin");
  staff = await seedStaff("staf@hegarclean.test", "Staf", "staff");
});

describe("migration", () => {
  it("locks the new tables with RLS", async () => {
    const rows = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class where relname in ('staff_members', 'lead_stage_history')`,
    );
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });

  it("stores staff e-mails in lower case only", async () => {
    await expect(db.query(`insert into staff_members (email, name, role) values ('Big@X.test', 'x', 'staff')`)).rejects.toThrow();
  });
});

describe("staff access", () => {
  it("lets in only active staff with a matching e-mail, and pins the auth user id", async () => {
    expect(await resolveStaff(db, { id: "00000000-0000-0000-0000-000000000001", email: "Owner@HegarClean.test" })).toMatchObject({ role: "owner" });
    // Another auth account with the same e-mail is refused after linking.
    expect(await resolveStaff(db, { id: "00000000-0000-0000-0000-000000000002", email: "owner@hegarclean.test" })).toBeNull();
    expect(await resolveStaff(db, { id: "00000000-0000-0000-0000-000000000003", email: "stranger@x.test" })).toBeNull();
    await updateStaff(db, owner, staff.id, { active: false });
    expect(await resolveStaff(db, { id: "00000000-0000-0000-0000-000000000004", email: "staf@hegarclean.test" })).toBeNull();
  });

  it("permissions by role", () => {
    expect(can("owner", "manage_staff")).toBe(true);
    expect(can("admin", "manage_staff")).toBe(false);
    expect(can("admin", "update_bookings")).toBe(true);
    expect(can("staff", "update_bookings")).toBe(false);
    expect(can("staff", "view")).toBe(true);
  });

  it("adds staff with validation and audit", async () => {
    const s = await addStaff(db, owner, { email: " Budi@HegarClean.test ", name: "Budi", role: "staff" });
    expect(s.email).toBe("budi@hegarclean.test");
    await expect(addStaff(db, owner, { email: "budi@hegarclean.test", name: "B", role: "staff" })).rejects.toThrow(StaffError);
    await expect(addStaff(db, owner, { email: "bukan-email", name: "B", role: "staff" })).rejects.toThrow("Email tidak valid");
    const [log] = await db.query<{ action: string; actor: string }>(`select action, actor from audit_logs where action = 'staff.add'`);
    expect(log).toEqual({ action: "staff.add", actor: owner.id });
  });

  it("never removes or demotes the last active owner", async () => {
    await expect(updateStaff(db, owner, owner.id, { role: "admin" })).rejects.toThrow("minimal satu owner");
    await expect(updateStaff(db, owner, owner.id, { active: false })).rejects.toThrow("minimal satu owner");
    await updateStaff(db, owner, admin.id, { role: "owner" });
    await updateStaff(db, owner, owner.id, { role: "admin" });
  });
});

describe("bookings", () => {
  it("lists with status, search and phone search the way admins type numbers", async () => {
    const a = await newBooking("Rina", "081234567890");
    await newBooking("Budi", "085700001111");
    expect((await listBookings(db, {})).total).toBe(2);
    expect((await listBookings(db, { q: "rina" })).rows.map((r) => r.reference)).toEqual([a]);
    expect((await listBookings(db, { q: "0812-3456" })).rows.map((r) => r.reference)).toEqual([a]);
    expect((await listBookings(db, { q: a })).total).toBe(1);
    expect((await listBookings(db, { status: "confirmed" })).total).toBe(0);
    expect((await listBookings(db, { q: "100%_" })).total).toBe(0);
    expect((await listBookings(db, {})).rows[0]!.items_summary).toContain("Sofa standar ×2");
  });

  it("phone search digits", () => {
    expect(phoneSearchDigits("0812-3456")).toBe("628123456");
    expect(phoneSearchDigits("+62 812")).toBe("62812");
    expect(phoneSearchDigits("Rina")).toBeNull();
    expect(phoneSearchDigits("12")).toBeNull();
  });

  it("confirms with an agreed date, records history and audit", async () => {
    const ref = await newBooking();
    await expect(changeBookingStatus(db, admin, { reference: ref, to: "confirmed", expectedStatus: "pending_confirmation" })).rejects.toThrow(
      "tanggal kunjungan",
    );
    await readyToConfirm(ref);
    await changeBookingStatus(db, admin, {
      reference: ref,
      to: "confirmed",
      expectedStatus: "pending_confirmation",
      scheduledDate: "2026-12-12",
      scheduledTime: "09:00",
      reason: "Sudah konfirmasi via WA",
    });
    const d = (await getBookingDetail(db, ref))!;
    expect(d.booking).toMatchObject({ status: "confirmed", scheduled_date: "2026-12-12", scheduled_time: "09:00", estimated_total: 190_000 });
    expect(d.items[0]).toMatchObject({ label: "Sofa standar", quantity: 2, line_total: 190_000 });
    expect(d.history.at(-1)).toMatchObject({ from_status: "pending_confirmation", to_status: "confirmed", changed_by_name: "Admin" });
    const [log] = await db.query<{ before: { status: string }; after: { status: string; confirmation: Record<string, unknown> } }>(
      `select before, after from audit_logs where action = 'booking.status' and entity_id = $1`,
      [ref],
    );
    expect(log).toMatchObject({ before: { status: "pending_confirmation" }, after: { status: "confirmed" } });
    expect(log!.after.confirmation).toMatchObject({ agreed_total: 200_000, down_payment_amount: 100_000, required_down_payment: 100_000, total_hpp: 100_000, margin_bps: 5_000, margin_owner_approved: false });
    const [row] = await db.query<{ confirmed_at: Date | null }>(`select confirmed_at from bookings where reference = $1`, [ref]);
    expect(row!.confirmed_at).not.toBeNull();
  });

  it("enforces transitions, reasons, roles and concurrent edits", async () => {
    const ref = await newBooking();
    await expect(changeBookingStatus(db, staff, { reference: ref, to: "cancelled", expectedStatus: "pending_confirmation", reason: "x" })).rejects.toThrow(
      WorkflowError,
    );
    await expect(changeBookingStatus(db, admin, { reference: ref, to: "completed", expectedStatus: "pending_confirmation" })).rejects.toThrow(
      "Tidak bisa",
    );
    await expect(changeBookingStatus(db, admin, { reference: ref, to: "cancelled", expectedStatus: "pending_confirmation" })).rejects.toThrow(
      "Alasan wajib",
    );
    await changeBookingStatus(db, admin, { reference: ref, to: "cancelled", expectedStatus: "pending_confirmation", reason: "Pelanggan batal" });
    // A second admin still looking at the old status cannot overwrite it.
    await expect(
      changeBookingStatus(db, owner, { reference: ref, to: "quotation_sent", expectedStatus: "pending_confirmation" }),
    ).rejects.toThrow("diubah orang lain");
    // Reopen needs a reason too.
    await changeBookingStatus(db, owner, { reference: ref, to: "pending_confirmation", expectedStatus: "cancelled", reason: "Salah klik" });
    expect((await getBookingDetail(db, ref))!.history.map((h) => h.to_status)).toEqual(["pending_confirmation", "cancelled", "pending_confirmation"]);
  });

  it("completed is final", () => {
    expect(nextBookingStatuses("completed")).toEqual([]);
  });
});

describe("booking confirmation gate (DP 50%, HPP, margin)", () => {
  it("keeps the old status when the agreed total is missing", async () => {
    const ref = await newBooking();
    await expect(confirm(ref)).rejects.toThrow("Isi total akhir");
    expect(await statusOf(ref)).toBe("pending_confirmation");
    expect(await db.query(`select 1 from booking_status_history h join bookings b on b.id = h.booking_id where b.reference = $1 and h.to_status = 'confirmed'`, [ref])).toHaveLength(0);
  });

  it("refuses an unverified down payment", async () => {
    const ref = await newBooking();
    await setAgreedTotal(db, admin, { reference: ref, agreedTotal: 200_000 });
    await saveBookingCosts(db, admin, { reference: ref, costs: costs() });
    await expect(confirm(ref)).rejects.toThrow("DP belum diverifikasi. Minimal Rp100.000");
    expect(await statusOf(ref)).toBe("pending_confirmation");
  });

  it("refuses a down payment below 50% of the agreed total and says how much is missing", async () => {
    const ref = await newBooking();
    await readyToConfirm(ref, 200_001, 100_000);
    // 50% of 200.001 rounds up to 100.001.
    await expect(confirm(ref)).rejects.toThrow("Minimal Rp100.001, kurang Rp1.");
    expect(await statusOf(ref)).toBe("pending_confirmation");
    await recordDownPayment(db, admin, { reference: ref, amount: 100_001 });
    await confirm(ref);
    expect(await statusOf(ref)).toBe("confirmed");
  });

  it("asks for HPP when costs are not filled in", async () => {
    const ref = await newBooking();
    await setAgreedTotal(db, admin, { reference: ref, agreedTotal: 200_000 });
    await recordDownPayment(db, admin, { reference: ref, amount: 100_000 });
    await expect(confirm(ref)).rejects.toThrow("Lengkapi HPP");
    // Zero pay counts as not filled in.
    await expect(
      saveBookingCosts(db, admin, { reference: ref, costs: costs({ compensation: { type: "fixed_per_job", amount: 0, workers: 2 } }) }),
    ).rejects.toThrow("Isi upah petugas");
    await expect(saveBookingCosts(db, admin, { reference: ref, costs: costs({ transport: 1.5 }) })).rejects.toThrow("Rupiah bulat");
    expect(await statusOf(ref)).toBe("pending_confirmation");
  });

  it("blocks a margin below 40% until the owner approves it with a reason, and audits the approval", async () => {
    const ref = await newBooking();
    // HPP Rp140.000 on Rp200.000 → margin 30%.
    await readyToConfirm(ref);
    await saveBookingCosts(db, admin, { reference: ref, costs: costs({ transport: 60_000 }) });
    await expect(confirm(ref)).rejects.toThrow("Margin kontribusi 30% di bawah target 40%");
    expect(await statusOf(ref)).toBe("pending_confirmation");

    await expect(approveLowMargin(db, admin, { reference: ref, reason: "Pelanggan lama" })).rejects.toThrow("Hanya owner");
    await expect(approveLowMargin(db, owner, { reference: ref, reason: "ok" })).rejects.toThrow("alasan");
    await approveLowMargin(db, owner, { reference: ref, reason: "Pelanggan lama, order rutin" });
    const [log] = await db.query<{ actor: string; reason: string; after: Record<string, unknown> }>(
      `select actor, reason, after from audit_logs where action = 'booking.margin_approval' and entity_id = $1`,
      [ref],
    );
    expect(log).toMatchObject({ actor: owner.id, reason: "Pelanggan lama, order rutin", after: { agreed_total: 200_000, total_hpp: 140_000, margin_bps: 3_000 } });

    // The approval covers exactly this total and HPP: a later change needs a new approval.
    await saveBookingCosts(db, admin, { reference: ref, costs: costs({ transport: 70_000 }) });
    await expect(confirm(ref)).rejects.toThrow("Perlu persetujuan owner");
    expect((await getBookingFinance(db, ref))!.evaluation.marginApproved).toBe(false);
    await saveBookingCosts(db, admin, { reference: ref, costs: costs({ transport: 60_000 }) });

    await confirm(ref);
    const [status] = await db.query<{ after: { confirmation: Record<string, unknown> } }>(
      `select after from audit_logs where action = 'booking.status' and entity_id = $1`,
      [ref],
    );
    expect(status!.after.confirmation).toMatchObject({ margin_bps: 3_000, margin_owner_approved: true });
  });

  it("refuses an owner approval when the margin already meets the target", async () => {
    const ref = await newBooking();
    await readyToConfirm(ref);
    await expect(approveLowMargin(db, owner, { reference: ref, reason: "Tidak perlu" })).rejects.toThrow("sudah memenuhi target");
  });

  it("validates totals and down payments, records who verified, and locks them after confirmation", async () => {
    const ref = await newBooking();
    await expect(recordDownPayment(db, admin, { reference: ref, amount: 50_000 })).rejects.toThrow("Isi total akhir");
    await expect(setAgreedTotal(db, admin, { reference: ref, agreedTotal: "abc" })).rejects.toThrow("Rupiah bulat");
    await expect(setAgreedTotal(db, admin, { reference: ref, agreedTotal: 0 })).rejects.toThrow("Rupiah bulat");
    await setAgreedTotal(db, admin, { reference: ref, agreedTotal: "200.000" });
    await expect(recordDownPayment(db, admin, { reference: ref, amount: 250_000 })).rejects.toThrow("lebih besar");
    await expect(setAgreedTotal(db, staff, { reference: ref, agreedTotal: 1 })).rejects.toThrow("akses");
    await readyToConfirm(ref);

    const f = (await getBookingFinance(db, ref))!;
    expect(f).toMatchObject({ estimatedTotal: 190_000, agreedTotal: 200_000, downPaymentAmount: 100_000, downPaymentVerifiedByName: "Admin", agreedTotalSetByName: "Admin" });
    expect(f.evaluation).toMatchObject({ requiredDownPayment: 100_000 });
    expect(f.evaluation.issues.map((i) => i.code)).toEqual(["schedule_missing"]);

    const actions = (await db.query<{ action: string }>(`select action from audit_logs where entity_id = $1 order by id`, [ref])).map((r) => r.action);
    expect(actions).toEqual(expect.arrayContaining(["booking.agreed_total", "booking.down_payment", "booking.costs"]));

    await confirm(ref);
    await expect(setAgreedTotal(db, admin, { reference: ref, agreedTotal: 150_000 })).rejects.toThrow("terkunci");
    await expect(saveBookingCosts(db, admin, { reference: ref, costs: costs() })).rejects.toThrow("terkunci");
  });

  it("rolls back the status change when the audit write fails", async () => {
    const ref = await newBooking();
    await readyToConfirm(ref);
    await db.query(`alter table audit_logs add constraint no_status_audit check (action <> 'booking.status')`);
    await expect(confirm(ref)).rejects.toThrow();
    expect(await statusOf(ref)).toBe("pending_confirmation");
    expect(await db.query(`select 1 from booking_status_history h join bookings b on b.id = h.booking_id where b.reference = $1 and h.to_status = 'confirmed'`, [ref])).toHaveLength(0);
  });

  it("keeps HPP and margins for owner and admin only", () => {
    expect(can("owner", "view_finance")).toBe(true);
    expect(can("admin", "view_finance")).toBe(true);
    expect(can("staff", "view_finance")).toBe(false);
    expect(can("admin", "approve_margin")).toBe(false);
    expect(can("owner", "approve_margin")).toBe(true);
  });

  it("legacy rows without the new columns stay readable", async () => {
    const ref = await newBooking();
    const f = (await getBookingFinance(db, ref))!;
    expect(f).toMatchObject({ agreedTotal: null, downPaymentAmount: null, costs: null, approval: null });
    expect(f.evaluation.ok).toBe(false);
  });
});

describe("leads", () => {
  async function newLead(): Promise<string> {
    const res = await handleCreateQuotation(
      {
        companyName: "PT Contoh",
        picName: "Sari",
        phone: "081298765432",
        businessCategory: "Hotel",
        propertyLocation: "Dago",
        requestedServices: ["Cuci Kasur & Spring Bed"],
      },
      { db, ipHash: null, now: NOW },
    );
    expect(res.status).toBe(201);
    return res.body.reference as string;
  }

  it("lists, searches and moves stages with history", async () => {
    const ref = await newLead();
    expect((await listLeads(db, { q: "contoh" })).total).toBe(1);
    expect((await listLeads(db, { stage: "lost" })).total).toBe(0);
    await changeLeadStage(db, admin, { reference: ref, to: "contacted", expectedStage: "new" });
    await expect(changeLeadStage(db, admin, { reference: ref, to: "lost", expectedStage: "contacted" })).rejects.toThrow("Alasan wajib");
    await changeLeadStage(db, admin, { reference: ref, to: "lost", expectedStage: "contacted", reason: "Harga tidak cocok" });
    await expect(changeLeadStage(db, staff, { reference: ref, to: "contacted", expectedStage: "lost", reason: "x" })).rejects.toThrow("akses");
    const d = (await getLeadDetail(db, ref))!;
    expect(d.lead.stage).toBe("lost");
    expect(d.history.map((h) => [h.to_stage, h.changed_by_name])).toEqual([
      ["contacted", "Admin"],
      ["lost", "Admin"],
    ]);
  });
});
