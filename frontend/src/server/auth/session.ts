import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "../db";
import type { Staff } from "../admin/staff";
import { can, type Permission } from "../admin/workflow";
import { createTimer } from "../timing";
import { resolveAuthState, type AuthState } from "./resolve";
import { createSupabaseServer } from "./supabase";

export type { AuthState } from "./resolve";

/** Current visitor, verified as described in resolveAuthState. Cached per request: layout, page and action share one check. */
export const getAuthState = cache(async (): Promise<AuthState> => {
  const supabase = await createSupabaseServer();
  const db = getDb();
  if (!supabase || !db) return { kind: "not_configured" };
  const timer = createTimer("admin_auth");
  const state = await resolveAuthState(supabase.auth, db, timer);
  timer.done(state.kind);
  return state;
});

/** Use at the top of every admin page and server action. */
export async function requireStaff(permission: Permission = "view"): Promise<Staff> {
  const state = await getAuthState();
  if (state.kind !== "staff") redirect("/admin/login");
  // Every role can view; pages that need more send others back to the booking list.
  if (!can(state.staff.role, permission)) redirect("/admin/bookings?akses=ditolak");
  return state.staff;
}
