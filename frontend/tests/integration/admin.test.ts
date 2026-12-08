import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/server/db-types";
import { handleCreateBooking, handleCreateQuotation } from "@/server/handlers";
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
    const [log] = await db.query<{ before: { status: string }; after: { status: string } }>(
      `select before, after from audit_logs where action = 'booking.status' and entity_id = $1`,
      [ref],
    );
    expect(log).toMatchObject({ before: { status: "pending_confirmation" }, after: { status: "confirmed" } });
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
