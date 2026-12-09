import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/server/db-types";
import { handleCreateBooking } from "@/server/handlers";
import { getBookingTeam, getWeekSchedule, setBookingTeam } from "@/server/admin/assignments";
import { recordDownPayment, saveBookingCosts, setAgreedTotal } from "@/server/admin/booking-finance";
import { changeBookingStatus, getBookingDetail, rescheduleBooking, WorkflowError } from "@/server/admin/bookings";
import type { Staff } from "@/server/admin/staff";
import { addEmployee, addTimeOff, listEmployees, listTimeOff, removeTimeOff, updateEmployee, type Employee } from "@/server/admin/team";
import { can } from "@/server/admin/workflow";
import { createTestDb } from "./pglite-db";

// A Wednesday well in the future, so the confirmation gate never sees a past date.
const DAY = "2027-03-10";
const NOW = new Date("2026-12-08T03:00:00Z");
let db: Db;
let owner: Staff;
let admin: Staff;
let staff: Staff;

async function seedStaff(email: string, name: string, role: Staff["role"]): Promise<Staff> {
  const [row] = await db.query<{ id: string }>(`insert into staff_members (email, name, role) values ($1, $2, $3) returning id`, [email, name, role]);
  return { id: row!.id, email, name, role, active: true, lastLoginAt: null };
}

const worker = (name: string, skills: string[] = ["furniture"], phone = "") => addEmployee(db, admin, { name, phone, skills, notes: "" });

/** A furniture booking moved through the confirmation gate to "confirmed" on DAY at `time`. */
async function confirmedBooking(time = "09:00", date = DAY): Promise<string> {
  const res = await handleCreateBooking(
    {
      lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }],
      customer: { name: "Rina", phone: "081234567890", area: "Cimahi", address: "Jl. Contoh 1" },
      schedule: { date: "", time: "" },
    },
    { db, ipHash: null, now: NOW },
  );
  const ref = res.body.reference as string;
  await setAgreedTotal(db, admin, { reference: ref, agreedTotal: 200_000 });
  await recordDownPayment(db, admin, { reference: ref, amount: 100_000 });
  await saveBookingCosts(db, admin, {
    reference: ref,
    costs: {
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
    },
  });
  await changeBookingStatus(db, admin, { reference: ref, to: "confirmed", expectedStatus: "pending_confirmation", scheduledDate: date, scheduledTime: time });
  return ref;
}

const statusOf = async (ref: string) => (await db.query<{ status: string }>(`select status from bookings where reference = $1`, [ref]))[0]!.status;
const assign = (ref: string, ids: string[], expectedStatus: "confirmed" | "assigned" | "in_progress" = "confirmed", durationMinutes = 180, leadId?: string) =>
  setBookingTeam(db, admin, { reference: ref, employeeIds: ids, durationMinutes, expectedStatus, leadId });

beforeEach(async () => {
  ({ db } = await createTestDb());
  owner = await seedStaff("owner@hegarclean.test", "Owner", "owner");
  admin = await seedStaff("admin@hegarclean.test", "Admin", "admin");
  staff = await seedStaff("staf@hegarclean.test", "Staf", "staff");
});

describe("migration", () => {
  it("locks the new tables with RLS", async () => {
    const rows = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class where relname in ('employees', 'employee_time_off', 'booking_assignments')`,
    );
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });

  it("refuses unknown skills and overlapping active slots at the database level", async () => {
    await expect(db.query(`insert into employees (name, skills) values ('x', array['menyetrika'])`)).rejects.toThrow();
    const a = await worker("Asep");
    const r1 = await confirmedBooking("09:00");
    const r2 = await confirmedBooking("10:00");
    const ids = await db.query<{ id: string }>(`select id from bookings where reference in ($1, $2) order by scheduled_time`, [r1, r2]);
    const insert = (bookingId: string, from: string, to: string) =>
      db.query(`insert into booking_assignments (booking_id, employee_id, slot, assigned_by) values ($1, $2, tstzrange($3::timestamptz, $4::timestamptz, '[)'), 'x')`, [
        bookingId,
        a.id,
        from,
        to,
      ]);
    await insert(ids[0]!.id, "2027-03-10T02:00:00Z", "2027-03-10T06:00:00Z");
    await expect(insert(ids[1]!.id, "2027-03-10T05:00:00Z", "2027-03-10T08:00:00Z")).rejects.toThrow();
    // Back to back is fine: slots are [start, end).
    await insert(ids[1]!.id, "2027-03-10T06:00:00Z", "2027-03-10T08:00:00Z");
  });
});

describe("team", () => {
  it("permissions: owner and admin manage the team, staff only read", async () => {
    expect(can("owner", "manage_team")).toBe(true);
    expect(can("admin", "manage_team")).toBe(true);
    expect(can("staff", "manage_team")).toBe(false);
    await expect(addEmployee(db, staff, { name: "X", phone: "", skills: [], notes: "" })).rejects.toThrow(WorkflowError);
  });

  it("adds and edits workers with validation and audit", async () => {
    await expect(addEmployee(db, admin, { name: " ", phone: "", skills: [], notes: "" })).rejects.toThrow("Nama wajib");
    await expect(addEmployee(db, admin, { name: "Asep", phone: "12", skills: [], notes: "" })).rejects.toThrow("WhatsApp tidak valid");
    await expect(addEmployee(db, admin, { name: "Asep", phone: "", skills: ["menyetrika"], notes: "" })).rejects.toThrow("Keahlian");
    const e = await addEmployee(db, admin, { name: " Asep ", phone: "0812-1111-2222", skills: ["furniture", "furniture", "vehicle"], notes: "" });
    expect(e).toMatchObject({ name: "Asep", phone_e164: "6281211112222", skills: ["furniture", "vehicle"], active: true, notes: null });
    const updated = await updateEmployee(db, owner, e.id, { name: "Asep S", phone: "", skills: ["residential"], notes: "Bawa vakum", active: false });
    expect(updated).toMatchObject({ name: "Asep S", phone_e164: null, skills: ["residential"], active: false, notes: "Bawa vakum" });
    expect((await listEmployees(db, { activeOnly: true })).map((x) => x.id)).not.toContain(e.id);
    const logs = await db.query<{ action: string }>(`select action from audit_logs where entity = 'employee' order by id`);
    expect(logs.map((l) => l.action)).toEqual(["employee.add", "employee.update"]);
  });

  it("records and removes time off", async () => {
    const e = await worker("Asep");
    await expect(addTimeOff(db, admin, { employeeId: e.id, startDate: "2027-03-12", endDate: "2027-03-11", reason: "" })).rejects.toThrow("sebelum");
    await addTimeOff(db, admin, { employeeId: e.id, startDate: "2027-03-11", endDate: "", reason: "Sakit" });
    const list = await listTimeOff(db, { from: "2027-03-01", to: "2027-03-31" });
    expect(list).toMatchObject([{ employee_name: "Asep", start_date: "2027-03-11", end_date: "2027-03-11", reason: "Sakit" }]);
    await removeTimeOff(db, admin, list[0]!.id);
    expect(await listTimeOff(db, { from: "2027-03-01", to: "2027-03-31" })).toHaveLength(0);
  });
});

describe("assignment", () => {
  let asep: Employee;
  let budi: Employee;

  beforeEach(async () => {
    asep = await worker("Asep", ["furniture"], "081211112222");
    budi = await worker("Budi", ["residential"]);
  });

  it("only after confirmation, with date and time", async () => {
    const res = await handleCreateBooking(
      {
        lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }],
        customer: { name: "Rina", phone: "081234567890", area: "Cimahi", address: "" },
        schedule: { date: "", time: "" },
      },
      { db, ipHash: null, now: NOW },
    );
    const ref = res.body.reference as string;
    await expect(setBookingTeam(db, admin, { reference: ref, employeeIds: [asep.id], durationMinutes: 180, expectedStatus: "pending_confirmation" })).rejects.toThrow(
      "setelah booking dikonfirmasi",
    );
    await expect(setBookingTeam(db, staff, { reference: ref, employeeIds: [asep.id], durationMinutes: 180, expectedStatus: "pending_confirmation" })).rejects.toThrow(
      "akses",
    );
  });

  it("assigns a team, moves the status, sets the lead, and audits", async () => {
    const ref = await confirmedBooking();
    await expect(assign(ref, [asep.id], "confirmed", 15)).rejects.toThrow("durasi");
    await assign(ref, [asep.id, budi.id], "confirmed", 150, budi.id);
    expect(await statusOf(ref)).toBe("assigned");
    const team = await getBookingTeam(db, ref);
    expect(team!.durationMinutes).toBe(150);
    expect(team!.members.map((m) => [m.name, m.is_lead])).toEqual([
      ["Budi", true],
      ["Asep", false],
    ]);
    expect(team!.categories).toEqual(["furniture"]);
    expect(team!.candidates.find((c) => c.id === budi.id)!.missingSkills).toEqual(["furniture"]);
    const d = await getBookingDetail(db, ref);
    expect(d!.history.at(-1)).toMatchObject({ from_status: "confirmed", to_status: "assigned", reason: "Tim ditugaskan" });
    const [log] = await db.query<{ after: { duration_minutes: number } }>(`select after from audit_logs where action = 'booking.team'`);
    expect(log!.after.duration_minutes).toBe(150);

    // Removing everyone sends it back to "Dikonfirmasi".
    await assign(ref, [], "assigned");
    expect(await statusOf(ref)).toBe("confirmed");
    expect((await getBookingTeam(db, ref))!.members).toHaveLength(0);
  });

  it("refuses double booking including the travel buffer, and names the clashing booking", async () => {
    const r1 = await confirmedBooking("09:00");
    const r2 = await confirmedBooking("13:00");
    const r3 = await confirmedBooking("13:15");
    await assign(r1, [asep.id], "confirmed", 180); // 09:00–12:00 + 60 min travel = until 13:00
    await assign(r2, [asep.id]); // starts exactly when the buffer ends: allowed
    expect(await statusOf(r2)).toBe("assigned");
    await expect(assign(r3, [asep.id])).rejects.toThrow(`Asep sudah ditugaskan di ${r2}`);
    const team = await getBookingTeam(db, r3);
    expect(team!.candidates.find((c) => c.id === asep.id)!.clashes).toEqual([r2]);
    // Lengthening r1 into r2's slot is refused too.
    await expect(assign(r1, [asep.id], "assigned", 270)).rejects.toThrow(r2);
  });

  it("blocks workers on leave and refuses leave over an existing job", async () => {
    const ref = await confirmedBooking();
    await addTimeOff(db, admin, { employeeId: budi.id, startDate: DAY, endDate: "", reason: "Cuti" });
    await expect(assign(ref, [budi.id])).rejects.toThrow("cuti/libur");
    expect((await getBookingTeam(db, ref))!.candidates.find((c) => c.id === budi.id)!.onLeave).toBe(true);
    await assign(ref, [asep.id]);
    await expect(addTimeOff(db, admin, { employeeId: asep.id, startDate: "2027-03-09", endDate: "2027-03-11", reason: "" })).rejects.toThrow(ref);
  });

  it("refuses to deactivate a worker with upcoming jobs", async () => {
    const ref = await confirmedBooking();
    await assign(ref, [asep.id]);
    await expect(updateEmployee(db, admin, asep.id, { name: "Asep", phone: "", skills: [], notes: "", active: false })).rejects.toThrow(ref);
  });

  it("frees the team when the booking is cancelled", async () => {
    const ref = await confirmedBooking();
    await assign(ref, [asep.id]);
    await changeBookingStatus(db, admin, { reference: ref, to: "cancelled", expectedStatus: "assigned", reason: "Pelanggan batal" });
    expect((await getBookingTeam(db, ref))!.members).toHaveLength(0);
    const other = await confirmedBooking("10:00");
    await assign(other, [asep.id]);
    expect(await statusOf(other)).toBe("assigned");
  });

  it("cannot pick 'Petugas ditugaskan' by hand without a team", async () => {
    const ref = await confirmedBooking();
    await expect(changeBookingStatus(db, admin, { reference: ref, to: "assigned", expectedStatus: "confirmed" })).rejects.toThrow("panel Tim");
  });

  it("reschedules with the team, refusing clashes and leave", async () => {
    const r1 = await confirmedBooking("09:00");
    const r2 = await confirmedBooking("14:00");
    await assign(r1, [asep.id]);
    await assign(r2, [asep.id]);
    await expect(
      rescheduleBooking(db, admin, { reference: r1, scheduledDate: DAY, scheduledTime: "12:00", reason: "Minta siang", expectedStatus: "assigned" }),
    ).rejects.toThrow(r2);
    await expect(
      rescheduleBooking(db, admin, { reference: r1, scheduledDate: DAY, scheduledTime: "10:00", reason: "", expectedStatus: "assigned" }),
    ).rejects.toThrow("Alasan");
    await rescheduleBooking(db, admin, { reference: r1, scheduledDate: "2027-03-11", scheduledTime: "10:00", reason: "Minta besok", expectedStatus: "assigned" });
    const d = await getBookingDetail(db, r1);
    expect(d!.booking).toMatchObject({ status: "assigned", scheduled_date: "2027-03-11", scheduled_time: "10:00" });
    expect(d!.history.at(-1)).toMatchObject({ from_status: "assigned", to_status: "assigned" });
    // The slot moved: r2's old clash is gone, and the new day is now taken.
    const r3 = await confirmedBooking("10:30", "2027-03-11");
    await expect(assign(r3, [asep.id])).rejects.toThrow(r1);
    await addTimeOff(db, admin, { employeeId: budi.id, startDate: "2027-03-12", endDate: "", reason: "" });
    await assign(r1, [asep.id, budi.id], "assigned");
    await expect(
      rescheduleBooking(db, admin, { reference: r1, scheduledDate: "2027-03-12", scheduledTime: "10:00", reason: "Mundur", expectedStatus: "assigned" }),
    ).rejects.toThrow("Budi");
  });

  it("builds the weekly schedule, filtered by worker", async () => {
    const r1 = await confirmedBooking("09:00");
    const r2 = await confirmedBooking("13:00", "2027-03-14");
    await assign(r1, [asep.id, budi.id], "confirmed", 180, asep.id);
    const week = await getWeekSchedule(db, "2027-03-08");
    expect(week.map((e) => e.reference)).toEqual([r1, r2]);
    expect(week[0]!.team.map((t) => [t.name, t.is_lead])).toEqual([
      ["Asep", true],
      ["Budi", false],
    ]);
    expect(week[1]!.team).toEqual([]);
    expect((await getWeekSchedule(db, "2027-03-08", budi.id)).map((e) => e.reference)).toEqual([r1]);
    expect(await getWeekSchedule(db, "2027-03-15")).toEqual([]);
  });
});
