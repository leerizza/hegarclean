/**
 * Staff accounts. Authentication is Supabase Auth; authorisation is this table:
 * only an ACTIVE staff member whose e-mail matches the signed-in user gets in.
 */
import type { Db } from "../db-types";
import { writeAudit } from "./audit";
import type { StaffRole } from "./workflow";

export interface Staff {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  active: boolean;
  lastLoginAt: string | null;
}

interface StaffRow {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  active: boolean;
  auth_user_id: string | null;
  last_login_at: string | Date | null;
}

const toStaff = (r: StaffRow): Staff => ({
  id: r.id,
  email: r.email,
  name: r.name,
  role: r.role,
  active: r.active,
  lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
});

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Map a signed-in Supabase user to a staff member. Links the auth user id on
 * first login; afterwards a different auth user with the same e-mail is refused.
 */
export async function resolveStaff(db: Db, user: { id: string; email: string | null | undefined }): Promise<Staff | null> {
  if (!user.email) return null;
  const rows = await db.query<StaffRow>(`select * from staff_members where email = $1 and active`, [normalizeEmail(user.email)]);
  const row = rows[0];
  if (!row) return null;
  if (row.auth_user_id && row.auth_user_id !== user.id) return null;
  if (!row.auth_user_id) {
    await db.query(`update staff_members set auth_user_id = $1 where id = $2 and auth_user_id is null`, [user.id, row.id]);
  }
  return toStaff(row);
}

export async function recordLogin(db: Db, staffId: string): Promise<void> {
  await db.query(`update staff_members set last_login_at = now() where id = $1`, [staffId]);
}

export async function listStaff(db: Db): Promise<Staff[]> {
  const rows = await db.query<StaffRow>(`select * from staff_members order by active desc, role, name`);
  return rows.map(toStaff);
}

export class StaffError extends Error {}

async function activeOwners(tx: Db): Promise<number> {
  const [r] = await tx.query<{ n: number }>(`select count(*)::int as n from staff_members where role = 'owner' and active`);
  return r?.n ?? 0;
}

export async function addStaff(db: Db, actor: Staff, input: { email: string; name: string; role: StaffRole }): Promise<Staff> {
  const email = normalizeEmail(input.email);
  const name = input.name.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new StaffError("Email tidak valid");
  if (!name || name.length > 120) throw new StaffError("Nama wajib diisi (maksimal 120 karakter)");
  return db.transaction(async (tx) => {
    const exists = await tx.query(`select 1 from staff_members where email = $1`, [email]);
    if (exists.length) throw new StaffError("Email ini sudah terdaftar");
    const [row] = await tx.query<StaffRow>(`insert into staff_members (email, name, role) values ($1, $2, $3) returning *`, [
      email,
      name,
      input.role,
    ]);
    await writeAudit(tx, { actor: actor.id, action: "staff.add", entity: "staff_member", entityId: row!.id, after: { email, name, role: input.role } });
    return toStaff(row!);
  });
}

/** Change role or active flag. The last active owner can never be removed or demoted. */
export async function updateStaff(
  db: Db,
  actor: Staff,
  staffId: string,
  change: { role?: StaffRole; active?: boolean },
): Promise<Staff> {
  return db.transaction(async (tx) => {
    const [before] = await tx.query<StaffRow>(`select * from staff_members where id = $1 for update`, [staffId]);
    if (!before) throw new StaffError("Staf tidak ditemukan");
    const role = change.role ?? before.role;
    const active = change.active ?? before.active;
    const losesOwner = before.role === "owner" && before.active && (role !== "owner" || !active);
    if (losesOwner && (await activeOwners(tx)) <= 1) throw new StaffError("Harus ada minimal satu owner aktif");
    const [after] = await tx.query<StaffRow>(`update staff_members set role = $2, active = $3 where id = $1 returning *`, [staffId, role, active]);
    await writeAudit(tx, {
      actor: actor.id,
      action: "staff.update",
      entity: "staff_member",
      entityId: staffId,
      before: { role: before.role, active: before.active },
      after: { role, active },
    });
    return toStaff(after!);
  });
}
