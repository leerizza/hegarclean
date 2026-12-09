/**
 * Field team: workers, their skills and time off. Workers are separate from
 * dashboard accounts (staff_members); most never log in.
 */
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";
import type { Db } from "../db-types";
import { writeAudit } from "./audit";
import { DATE_RE, isSkill } from "./scheduling";
import type { Staff } from "./staff";
import { WorkflowError, can } from "./workflow";

export interface Employee {
  id: string;
  name: string;
  phone_e164: string | null;
  skills: string[];
  active: boolean;
  notes: string | null;
}

export interface TimeOff {
  id: number;
  employee_id: string;
  employee_name: string;
  start_date: string;
  end_date: string;
  reason: string | null;
}

const EMPLOYEE_COLS = `id, name, phone_e164, skills, active, notes`;

function assertCan(actor: Staff) {
  if (!can(actor.role, "manage_team")) throw new WorkflowError("Anda tidak punya akses mengatur tim");
}

export async function listEmployees(db: Db, opts: { activeOnly?: boolean } = {}): Promise<Employee[]> {
  return db.query<Employee>(`select ${EMPLOYEE_COLS} from employees ${opts.activeOnly ? "where active" : ""} order by active desc, name`);
}

/** Upcoming and current time off (ending today or later), plus anything overlapping [from, to] when given. */
export async function listTimeOff(db: Db, range: { from: string; to: string }): Promise<TimeOff[]> {
  return db.query<TimeOff>(
    `select t.id::int as id, t.employee_id, e.name as employee_name, to_char(t.start_date, 'YYYY-MM-DD') as start_date,
            to_char(t.end_date, 'YYYY-MM-DD') as end_date, t.reason
       from employee_time_off t join employees e on e.id = t.employee_id
      where t.end_date >= $1::date and t.start_date <= $2::date
      order by t.start_date, e.name`,
    [range.from, range.to],
  );
}

export interface EmployeeInput {
  name: string;
  phone: string;
  skills: string[];
  notes: string;
}

function cleanEmployee(input: EmployeeInput) {
  const name = input.name.trim();
  if (!name || name.length > 120) throw new WorkflowError("Nama wajib diisi (maksimal 120 karakter)");
  const rawPhone = input.phone.trim();
  const phone = rawPhone ? normalizeWhatsAppNumber(rawPhone) : null;
  if (rawPhone && !phone) throw new WorkflowError("Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890");
  const skills = [...new Set(input.skills)];
  if (!skills.every(isSkill)) throw new WorkflowError("Keahlian tidak dikenal");
  const notes = input.notes.trim() || null;
  if (notes && notes.length > 500) throw new WorkflowError("Catatan maksimal 500 karakter");
  return { name, phone, skills, notes };
}

export async function addEmployee(db: Db, actor: Staff, input: EmployeeInput): Promise<Employee> {
  assertCan(actor);
  const e = cleanEmployee(input);
  return db.transaction(async (tx) => {
    const [row] = await tx.query<Employee>(
      `insert into employees (name, phone_e164, skills, notes) values ($1, $2, $3::text[], $4) returning ${EMPLOYEE_COLS}`,
      [e.name, e.phone, e.skills, e.notes],
    );
    await writeAudit(tx, { actor: actor.id, action: "employee.add", entity: "employee", entityId: row!.id, after: e });
    return row!;
  });
}

/** Future (today or later) active assignments of one worker, for clear "release first" errors. */
async function upcomingAssignments(tx: Db, employeeId: string, range?: { from: string; to: string }): Promise<string[]> {
  const rows = await tx.query<{ reference: string }>(
    `select distinct b.reference, b.scheduled_date from booking_assignments a join bookings b on b.id = a.booking_id
      where a.employee_id = $1 and a.released_at is null and b.status not in ('completed', 'cancelled')
        and b.scheduled_date >= coalesce($2::date, (now() at time zone 'Asia/Jakarta')::date)
        and ($3::date is null or b.scheduled_date <= $3::date)
      order by b.scheduled_date`,
    [employeeId, range?.from ?? null, range?.to ?? null],
  );
  return rows.map((r) => r.reference);
}

export async function updateEmployee(db: Db, actor: Staff, id: string, input: EmployeeInput & { active: boolean }): Promise<Employee> {
  assertCan(actor);
  const e = cleanEmployee(input);
  return db.transaction(async (tx) => {
    const [before] = await tx.query<Employee>(`select ${EMPLOYEE_COLS} from employees where id = $1 for update`, [id]);
    if (!before) throw new WorkflowError("Petugas tidak ditemukan");
    if (before.active && !input.active) {
      const refs = await upcomingAssignments(tx, id);
      if (refs.length) throw new WorkflowError(`Lepaskan dulu ${before.name} dari booking yang akan datang: ${refs.join(", ")}`);
    }
    const [after] = await tx.query<Employee>(
      `update employees set name = $2, phone_e164 = $3, skills = $4::text[], notes = $5, active = $6 where id = $1 returning ${EMPLOYEE_COLS}`,
      [id, e.name, e.phone, e.skills, e.notes, input.active],
    );
    await writeAudit(tx, { actor: actor.id, action: "employee.update", entity: "employee", entityId: id, before, after });
    return after!;
  });
}

export async function addTimeOff(
  db: Db,
  actor: Staff,
  input: { employeeId: string; startDate: string; endDate: string; reason: string },
): Promise<void> {
  assertCan(actor);
  const start = input.startDate.trim();
  const end = input.endDate.trim() || start;
  if (!DATE_RE.test(start) || !DATE_RE.test(end)) throw new WorkflowError("Isi tanggal mulai (dan selesai) yang valid");
  if (end < start) throw new WorkflowError("Tanggal selesai tidak boleh sebelum tanggal mulai");
  const reason = input.reason.trim() || null;
  if (reason && reason.length > 200) throw new WorkflowError("Keterangan maksimal 200 karakter");
  await db.transaction(async (tx) => {
    const [emp] = await tx.query<{ name: string }>(`select name from employees where id = $1 for update`, [input.employeeId]);
    if (!emp) throw new WorkflowError("Petugas tidak ditemukan");
    const refs = await upcomingAssignments(tx, input.employeeId, { from: start, to: end });
    if (refs.length) throw new WorkflowError(`${emp.name} sudah ditugaskan di ${refs.join(", ")} pada tanggal itu. Lepaskan dulu dari booking tersebut.`);
    const [row] = await tx.query<{ id: number }>(
      `insert into employee_time_off (employee_id, start_date, end_date, reason, created_by) values ($1, $2::date, $3::date, $4, $5) returning id::int as id`,
      [input.employeeId, start, end, reason, actor.id],
    );
    await writeAudit(tx, {
      actor: actor.id,
      action: "employee.time_off.add",
      entity: "employee",
      entityId: input.employeeId,
      after: { id: row!.id, start, end, reason },
    });
  });
}

export async function removeTimeOff(db: Db, actor: Staff, id: number): Promise<void> {
  assertCan(actor);
  await db.transaction(async (tx) => {
    const [row] = await tx.query<{ employee_id: string; start_date: string; end_date: string; reason: string | null }>(
      `delete from employee_time_off where id = $1
       returning employee_id, to_char(start_date, 'YYYY-MM-DD') as start_date, to_char(end_date, 'YYYY-MM-DD') as end_date, reason`,
      [id],
    );
    if (!row) throw new WorkflowError("Data cuti tidak ditemukan");
    await writeAudit(tx, { actor: actor.id, action: "employee.time_off.remove", entity: "employee", entityId: row.employee_id, before: { id, ...row } });
  });
}
