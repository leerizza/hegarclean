"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { approveLowMargin, recordDownPayment, saveBookingCosts, setAgreedTotal } from "@/server/admin/booking-finance";
import { setBookingTeam } from "@/server/admin/assignments";
import { changeBookingStatus, rescheduleBooking, WorkflowError } from "@/server/admin/bookings";
import { parseDurationHours } from "@/server/admin/scheduling";
import { addEmployee, addTimeOff, removeTimeOff, updateEmployee } from "@/server/admin/team";
import { changeLeadStage } from "@/server/admin/leads";
import { addStaff, recordLogin, resolveStaff, StaffError, updateStaff } from "@/server/admin/staff";
import { isBookingStatus, isLeadStage, type StaffRole } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { createSupabaseServer } from "@/server/auth/supabase";
import { getDb } from "@/server/db";
import { createTimer } from "@/server/timing";

export interface ActionState {
  error?: string;
  ok?: string;
}

const str = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

/** Known, user-facing errors are shown; anything else is logged without data and shown generically. */
function failure(err: unknown): ActionState {
  if (err instanceof WorkflowError || err instanceof StaffError) return { error: err.message };
  console.error("[admin] action failed:", (err as Error)?.message ?? err);
  return { error: "Terjadi kesalahan. Coba lagi." };
}

export async function signIn(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createSupabaseServer();
  const db = getDb();
  if (!supabase || !db) return { error: "Dashboard belum diaktifkan." };
  const email = str(fd, "email").trim();
  const password = str(fd, "password");
  if (!email || !password) return { error: "Isi email dan password." };

  const timer = createTimer("signin");
  const { data, error } = await timer.step("auth", () => supabase.auth.signInWithPassword({ email, password }));
  if (error || !data.user) {
    timer.done("bad_credentials");
    return { error: "Email atau password salah." };
  }
  const user = data.user;
  const staff = await timer.step("staff", () => resolveStaff(db, { id: user.id, email: user.email }));
  if (!staff) {
    await timer.step("signout", () => supabase.auth.signOut());
    timer.done("not_staff");
    return { error: "Akun ini belum terdaftar sebagai staf aktif. Hubungi owner." };
  }
  // last_login_at is still written, but after the response, so the booking list is not held up by it.
  after(() => recordLogin(db, staff.id).catch((err) => console.error("[admin] recordLogin failed:", (err as Error)?.message ?? err)));
  timer.done("ok");
  // The redirect renders /admin/bookings in this same response (its admin_auth and bookings_list timings follow).
  redirect("/admin/bookings");
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServer();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

export async function updateBookingStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("update_bookings");
  const reference = str(fd, "reference");
  const to = str(fd, "to");
  const expected = str(fd, "expected");
  if (!isBookingStatus(to) || !isBookingStatus(expected)) return { error: "Pilih status." };
  try {
    await changeBookingStatus(getDb()!, actor, {
      reference,
      to,
      expectedStatus: expected,
      reason: str(fd, "reason"),
      scheduledDate: str(fd, "date"),
      scheduledTime: str(fd, "time"),
    });
  } catch (err) {
    return failure(err);
  }
  revalidatePath(`/admin/bookings/${reference}`);
  revalidatePath("/admin/bookings");
  return { ok: "Status diperbarui." };
}

function revalidateBooking(reference: string) {
  revalidatePath(`/admin/bookings/${reference}`);
  revalidatePath("/admin/bookings");
}

export async function updateAgreedTotal(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("view_finance");
  const reference = str(fd, "reference");
  try {
    await setAgreedTotal(getDb()!, actor, { reference, agreedTotal: str(fd, "agreed_total") });
  } catch (err) {
    return failure(err);
  }
  revalidateBooking(reference);
  return { ok: "Total akhir disimpan." };
}

export async function verifyDownPayment(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("view_finance");
  const reference = str(fd, "reference");
  try {
    await recordDownPayment(getDb()!, actor, { reference, amount: str(fd, "amount") });
  } catch (err) {
    return failure(err);
  }
  revalidateBooking(reference);
  return { ok: "DP tercatat sebagai sudah diverifikasi." };
}

/** "150.000" / "150000" → 150000; empty → 0. Anything else → NaN so validation explains it. */
function rupiahField(fd: FormData, key: string): number {
  const v = str(fd, key).replace(/[.\s]/g, "").replace(/^Rp/i, "");
  return v === "" ? 0 : Number(v);
}

/** "2,5" / "2.5" → 250 basis points; empty → 0. */
function percentField(fd: FormData, key: string): number {
  const v = str(fd, key).trim().replace(",", ".");
  return v === "" ? 0 : Math.round(Number(v) * 100);
}

export async function updateBookingCosts(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("view_finance");
  const reference = str(fd, "reference");
  const type = str(fd, "comp_type");
  const rate = rupiahField(fd, "comp_rate");
  const workers = Number(str(fd, "comp_workers") || "1");
  const duration = Number(str(fd, "comp_duration").replace(",", ".") || "0");
  const compensation =
    type === "percentage"
      ? { type, bps: percentField(fd, "comp_pct") }
      : type === "hourly"
        ? { type, ratePerHour: rate, hours: duration, workers }
        : type === "daily"
          ? { type, ratePerDay: rate, days: duration, workers }
          : { type: "fixed_per_job", amount: rate, workers };
  try {
    await saveBookingCosts(getDb()!, actor, {
      reference,
      costs: {
        compensation,
        transport: rupiahField(fd, "transport"),
        fuel: rupiahField(fd, "fuel"),
        parking: rupiahField(fd, "parking"),
        toll: rupiahField(fd, "toll"),
        materials: rupiahField(fd, "materials"),
        equipmentDepreciation: rupiahField(fd, "equipment"),
        paymentFeeBps: percentField(fd, "fee_pct"),
        paymentFeeFixed: rupiahField(fd, "fee_fixed"),
        other: rupiahField(fd, "other"),
      },
    });
  } catch (err) {
    return failure(err);
  }
  revalidateBooking(reference);
  return { ok: "HPP disimpan." };
}

export async function approveBookingMargin(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("approve_margin");
  const reference = str(fd, "reference");
  try {
    await approveLowMargin(getDb()!, actor, { reference, reason: str(fd, "reason") });
  } catch (err) {
    return failure(err);
  }
  revalidateBooking(reference);
  return { ok: "Margin disetujui owner." };
}

export async function updateLeadStage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("update_leads");
  const reference = str(fd, "reference");
  const to = str(fd, "to");
  const expected = str(fd, "expected");
  if (!isLeadStage(to) || !isLeadStage(expected)) return { error: "Pilih tahap." };
  try {
    await changeLeadStage(getDb()!, actor, { reference, to, expectedStage: expected, reason: str(fd, "reason") });
  } catch (err) {
    return failure(err);
  }
  revalidatePath(`/admin/leads/${reference}`);
  revalidatePath("/admin/leads");
  return { ok: "Tahap diperbarui." };
}

const ROLES: StaffRole[] = ["owner", "admin", "staff"];
const isRole = (v: string): v is StaffRole => (ROLES as string[]).includes(v);

export async function addStaffMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_staff");
  const role = str(fd, "role");
  if (!isRole(role)) return { error: "Pilih peran." };
  try {
    const s = await addStaff(getDb()!, actor, { email: str(fd, "email"), name: str(fd, "name"), role });
    revalidatePath("/admin/staff");
    return { ok: `${s.name} ditambahkan. Buat akun login untuk ${s.email} di Supabase (lihat petunjuk di bawah).` };
  } catch (err) {
    return failure(err);
  }
}

export async function updateStaffMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_staff");
  const id = str(fd, "id");
  const role = str(fd, "role");
  const active = str(fd, "active");
  try {
    await updateStaff(getDb()!, actor, id, {
      ...(isRole(role) ? { role } : {}),
      ...(active === "true" || active === "false" ? { active: active === "true" } : {}),
    });
  } catch (err) {
    return failure(err);
  }
  revalidatePath("/admin/staff");
  return { ok: "Disimpan." };
}

export async function rescheduleBookingVisit(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("update_bookings");
  const reference = str(fd, "reference");
  const expected = str(fd, "expected");
  if (!isBookingStatus(expected)) return { error: "Muat ulang halaman." };
  try {
    await rescheduleBooking(getDb()!, actor, {
      reference,
      scheduledDate: str(fd, "date"),
      scheduledTime: str(fd, "time"),
      reason: str(fd, "reason"),
      expectedStatus: expected,
    });
  } catch (err) {
    return failure(err);
  }
  revalidateBooking(reference);
  revalidatePath("/admin/jadwal");
  return { ok: "Jadwal dipindah." };
}

export async function updateBookingTeam(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_team");
  const reference = str(fd, "reference");
  const expected = str(fd, "expected");
  if (!isBookingStatus(expected)) return { error: "Muat ulang halaman." };
  const duration = parseDurationHours(str(fd, "duration"));
  if (duration === null) return { error: "Isi perkiraan durasi dalam jam, misalnya 3 atau 2,5 (maksimal 12 jam)." };
  const employeeIds = fd.getAll("employee").filter((v): v is string => typeof v === "string" && v !== "");
  try {
    await setBookingTeam(getDb()!, actor, { reference, employeeIds, leadId: str(fd, "lead") || null, durationMinutes: duration, expectedStatus: expected });
  } catch (err) {
    return failure(err);
  }
  revalidateBooking(reference);
  revalidatePath("/admin/jadwal");
  return { ok: employeeIds.length ? "Tim disimpan." : "Semua petugas dilepas." };
}

function employeeFields(fd: FormData) {
  return {
    name: str(fd, "name"),
    phone: str(fd, "phone"),
    skills: fd.getAll("skills").filter((v): v is string => typeof v === "string"),
    notes: str(fd, "notes"),
  };
}

export async function addTeamMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_team");
  try {
    const e = await addEmployee(getDb()!, actor, employeeFields(fd));
    revalidatePath("/admin/tim");
    return { ok: `${e.name} ditambahkan ke tim.` };
  } catch (err) {
    return failure(err);
  }
}

export async function updateTeamMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_team");
  try {
    await updateEmployee(getDb()!, actor, str(fd, "id"), { ...employeeFields(fd), active: fd.getAll("active").includes("true") });
  } catch (err) {
    return failure(err);
  }
  revalidatePath("/admin/tim");
  return { ok: "Disimpan." };
}

export async function addTeamTimeOff(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_team");
  try {
    await addTimeOff(getDb()!, actor, { employeeId: str(fd, "employee"), startDate: str(fd, "start"), endDate: str(fd, "end"), reason: str(fd, "reason") });
  } catch (err) {
    return failure(err);
  }
  revalidatePath("/admin/tim");
  revalidatePath("/admin/jadwal");
  return { ok: "Cuti/libur dicatat." };
}

export async function removeTeamTimeOff(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const actor = await requireStaff("manage_team");
  const id = Number(str(fd, "id"));
  if (!Number.isInteger(id) || id <= 0) return { error: "Muat ulang halaman." };
  try {
    await removeTimeOff(getDb()!, actor, id);
  } catch (err) {
    return failure(err);
  }
  revalidatePath("/admin/tim");
  revalidatePath("/admin/jadwal");
  return { ok: "Dihapus." };
}
