import type { Db } from "../db-types";
import { resolveStaff, type Staff } from "../admin/staff";
import type { Timer } from "../timing";

export type AuthState =
  | { kind: "not_configured" }
  | { kind: "signed_out" }
  | { kind: "not_staff"; email: string | null }
  | { kind: "staff"; staff: Staff };

/** The part of the Supabase auth client used here. */
export interface ClaimsVerifier {
  getClaims(): Promise<{ data: { claims: { sub?: string; email?: string } } | null; error: unknown }>;
}

/**
 * Who is signed in, mapped to an active staff member.
 *
 * Every /admin request (pages and server actions) first passes proxy.ts, which
 * calls getUser() against the Supabase Auth server: that refreshes the cookies
 * and catches revoked sessions. Within the same request pages only need the
 * identity, so getClaims() checks the JWT signature and expiry locally
 * (asymmetric signing keys, JWKS cached per instance). With a symmetric
 * (legacy) key, getClaims() itself falls back to getUser(), so the check is
 * never weaker. Staff access is always read from the database.
 */
export async function resolveAuthState(auth: ClaimsVerifier, db: Db, timer: Timer): Promise<AuthState> {
  const { data, error } = await timer.step("verify", () => auth.getClaims());
  const sub = data?.claims?.sub;
  if (error || !sub) return { kind: "signed_out" };
  const email = data.claims.email;
  const staff = await timer.step("staff", () => resolveStaff(db, { id: sub, email }));
  return staff ? { kind: "staff", staff } : { kind: "not_staff", email: email ?? null };
}
