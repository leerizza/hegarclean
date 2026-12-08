import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "../db";
import { resolveStaff, type Staff } from "../admin/staff";
import { can, type Permission } from "../admin/workflow";
import { createSupabaseServer } from "./supabase";

export type AuthState =
  | { kind: "not_configured" }
  | { kind: "signed_out" }
  | { kind: "not_staff"; email: string | null }
  | { kind: "staff"; staff: Staff };

/** Current visitor, verified against the Supabase Auth server (getUser), then mapped to staff_members. Cached per request. */
export const getAuthState = cache(async (): Promise<AuthState> => {
  const supabase = await createSupabaseServer();
  const db = getDb();
  if (!supabase || !db) return { kind: "not_configured" };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { kind: "signed_out" };
  const staff = await resolveStaff(db, { id: data.user.id, email: data.user.email });
  return staff ? { kind: "staff", staff } : { kind: "not_staff", email: data.user.email ?? null };
});

/** Use at the top of every admin page and server action. */
export async function requireStaff(permission: Permission = "view"): Promise<Staff> {
  const state = await getAuthState();
  if (state.kind !== "staff") redirect("/admin/login");
  // Every role can view; pages that need more send others back to the booking list.
  if (!can(state.staff.role, permission)) redirect("/admin/bookings?akses=ditolak");
  return state.staff;
}
