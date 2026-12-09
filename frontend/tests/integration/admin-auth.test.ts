import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/server/db-types";
import { listBookings } from "@/server/admin/bookings";
import { resolveAuthState, type ClaimsVerifier } from "@/server/auth/resolve";
import { handleCreateBooking } from "@/server/handlers";
import { createTimer } from "@/server/timing";
import { createTestDb } from "./pglite-db";

/** Synthetic identities only. */
const STAFF_EMAIL = "uji.admin@example.test";
const AUTH_ID = "00000000-0000-4000-8000-000000000001";

let db: Db;
let lines: string[];

beforeEach(async () => {
  ({ db } = await createTestDb());
  lines = [];
  await db.query(`insert into staff_members (email, name, role) values ($1, 'Uji Admin', 'admin')`, [STAFF_EMAIL]);
});

/** Counts verifications; getUser must never be reached from page rendering. */
function verifier(claims: { sub?: string; email?: string } | null, error: unknown = null) {
  const calls = { getClaims: 0, getUser: 0 };
  const auth: ClaimsVerifier & { getUser(): never } = {
    async getClaims() {
      calls.getClaims++;
      return { data: claims ? { claims } : null, error };
    },
    getUser() {
      calls.getUser++;
      throw new Error("page rendering must not call the Auth server a second time");
    },
  };
  return { auth, calls };
}

const timer = () => createTimer("admin_auth", undefined, (l) => lines.push(l));

describe("admin auth per request", () => {
  it("verifies the session once and reads staff access from the database", async () => {
    const { auth, calls } = verifier({ sub: AUTH_ID, email: STAFF_EMAIL });
    const t = timer();
    const state = await resolveAuthState(auth, db, t);
    expect(state).toMatchObject({ kind: "staff", staff: { email: STAFF_EMAIL, role: "admin" } });
    expect(calls).toEqual({ getClaims: 1, getUser: 0 });
    // First login links the auth user id.
    expect(await db.query(`select auth_user_id from staff_members where email = $1`, [STAFF_EMAIL])).toEqual([{ auth_user_id: AUTH_ID }]);
    t.done(state.kind);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^\[timing\] \{"flow":"admin_auth","outcome":"staff","verify_ms":\d+,"staff_ms":\d+,"total_ms":\d+\}$/);
  });

  it("treats missing, invalid or expired sessions as signed out without touching staff data", async () => {
    for (const [claims, error] of [
      [null, null],
      [null, new Error("invalid JWT")],
      [{ email: STAFF_EMAIL }, null], // no subject
    ] as const) {
      const { auth } = verifier(claims, error);
      expect(await resolveAuthState(auth, db, timer())).toEqual({ kind: "signed_out" });
    }
    expect(await db.query(`select auth_user_id from staff_members`)).toEqual([{ auth_user_id: null }]);
  });

  it("keeps refusing unknown, inactive and mismatched accounts", async () => {
    const { auth: unknown } = verifier({ sub: AUTH_ID, email: "bukan.staf@example.test" });
    expect(await resolveAuthState(unknown, db, timer())).toEqual({ kind: "not_staff", email: "bukan.staf@example.test" });

    await resolveAuthState(verifier({ sub: AUTH_ID, email: STAFF_EMAIL }).auth, db, timer());
    const { auth: otherUser } = verifier({ sub: "00000000-0000-4000-8000-000000000002", email: STAFF_EMAIL });
    expect((await resolveAuthState(otherUser, db, timer())).kind).toBe("not_staff");

    await db.query(`update staff_members set active = false`);
    expect((await resolveAuthState(verifier({ sub: AUTH_ID, email: STAFF_EMAIL }).auth, db, timer())).kind).toBe("not_staff");
  });

  it("never logs e-mail, user id or tokens", async () => {
    const { auth } = verifier({ sub: AUTH_ID, email: STAFF_EMAIL });
    const t = timer();
    t.done((await resolveAuthState(auth, db, t)).kind);
    const all = lines.join("\n");
    for (const secret of [STAFF_EMAIL, AUTH_ID, "uji", "@"]) expect(all).not.toContain(secret);
  });
});

describe("booking list", () => {
  it("runs the count and the page query side by side, with the same results", async () => {
    for (const phone of ["081200000001", "081200000002"]) {
      await handleCreateBooking(
        { lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }], customer: { name: "Uji Sintetis", phone } },
        { db, ipHash: phone, now: new Date("2026-12-08T03:00:00Z") },
      );
    }
    let inFlight = 0;
    let maxInFlight = 0;
    const tracked: Db = {
      async query(text, params) {
        maxInFlight = Math.max(maxInFlight, ++inFlight);
        try {
          return await db.query(text, params);
        } finally {
          inFlight--;
        }
      },
      transaction: (fn) => db.transaction(fn),
    };
    const res = await listBookings(tracked, { q: "0812-0000-0002" });
    expect(maxInFlight).toBe(2);
    expect(res.total).toBe(1);
    expect(res.rows.map((r) => r.phone_e164)).toEqual(["6281200000002"]);
  });
});
