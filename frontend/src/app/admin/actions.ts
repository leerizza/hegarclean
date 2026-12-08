"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changeBookingStatus, WorkflowError } from "@/server/admin/bookings";
import { changeLeadStage } from "@/server/admin/leads";
import { addStaff, recordLogin, resolveStaff, StaffError, updateStaff } from "@/server/admin/staff";
import { isBookingStatus, isLeadStage, type StaffRole } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { createSupabaseServer } from "@/server/auth/supabase";
import { getDb } from "@/server/db";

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

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email atau password salah." };
  const staff = await resolveStaff(db, { id: data.user.id, email: data.user.email });
  if (!staff) {
    await supabase.auth.signOut();
    return { error: "Akun ini belum terdaftar sebagai staf aktif. Hubungi owner." };
  }
  await recordLogin(db, staff.id);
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
