/**
 * Job assignment and the weekly schedule.
 *
 * An assignment books a worker from the visit start until start + job duration
 * + travel buffer. The database refuses overlapping active assignments for the
 * same worker (exclusion constraint booking_assignments_no_overlap); the checks
 * here run first so the admin gets a clear message naming the clashing booking.
 */
import { schedulingPolicy } from "@/config/rules";
import { getServiceById } from "@/lib/catalog";
import type { Db } from "../db-types";
import { writeAudit } from "./audit";
import { DATE_RE, addDays } from "./scheduling";
import type { Staff } from "./staff";
import { WorkflowError, bookingStatusLabels, can, type BookingStatus } from "./workflow";

/** Statuses whose schedule is locked (after the DP/margin gate): only these get a team. */
export const ASSIGNABLE: BookingStatus[] = ["confirmed", "assigned", "in_progress"];

/** Postgres exclusion_violation, raised by booking_assignments_no_overlap. */
export function isOverlapViolation(err: unknown): boolean {
  return (err as { code?: string })?.code === "23P01";
}

export const OVERLAP_RACE_MESSAGE = "Jadwal petugas bentrok dengan booking lain yang baru saja disimpan. Muat ulang halaman lalu coba lagi.";

/** Slot SQL for visit date $d + time $t, lasting $m minutes (job + travel buffer), in Asia/Jakarta. */
const slotSql = (d: string, t: string, m: string) =>
  `tstzrange(((${d}::date + ${t}::time) at time zone '${schedulingPolicy.timeZone}'),
             ((${d}::date + ${t}::time) at time zone '${schedulingPolicy.timeZone}') + make_interval(mins => ${m}::int), '[)')`;

const blockedMinutes = (durationMinutes: number) => durationMinutes + schedulingPolicy.travelBufferMinutes;

interface Clash {
  employee_id: string;
  name: string;
  reference: string;
}

/** Active assignments on OTHER bookings that overlap this visit, for the given workers. */
async function findClashes(tx: Db, bookingId: string, employeeIds: string[], date: string, time: string, durationMinutes: number): Promise<Clash[]> {
  if (!employeeIds.length) return [];
  return tx.query<Clash>(
    `select a.employee_id, e.name, b.reference
       from booking_assignments a join bookings b on b.id = a.booking_id join employees e on e.id = a.employee_id
      where a.released_at is null and a.booking_id <> $1 and a.employee_id = any($2::uuid[])
        and a.slot && ${slotSql("$3", "$4", "$5")}
      order by e.name, b.reference`,
    [bookingId, employeeIds, date, time, blockedMinutes(durationMinutes)],
  );
}

async function findOnLeave(tx: Db, employeeIds: string[], date: string): Promise<{ employee_id: string; name: string }[]> {
  if (!employeeIds.length) return [];
  return tx.query(
    `select distinct t.employee_id, e.name from employee_time_off t join employees e on e.id = t.employee_id
      where t.employee_id = any($1::uuid[]) and $2::date between t.start_date and t.end_date order by e.name`,
    [employeeIds, date],
  );
}

const clashMessage = (clashes: Clash[]) =>
  `Jadwal bentrok: ${clashes.map((c) => `${c.name} sudah ditugaskan di ${c.reference}`).join("; ")} (termasuk ${schedulingPolicy.travelBufferMinutes} menit perjalanan).`;

/** Service categories of a booking, from its line items (for skill matching). */
async function bookingCategories(tx: Db, bookingId: string): Promise<string[]> {
  const rows = await tx.query<{ service_id: string }>(`select distinct service_id from booking_items where booking_id = $1`, [bookingId]);
  return [...new Set(rows.map((r) => getServiceById(r.service_id)?.category).filter((c): c is NonNullable<typeof c> => !!c))];
}

export interface TeamMember {
  employee_id: string;
  name: string;
  phone_e164: string | null;
  is_lead: boolean;
}

export interface TeamCandidate {
  id: string;
  name: string;
  skills: string[];
  /** Missing skills for this booking's service categories. */
  missingSkills: string[];
  onLeave: boolean;
  /** References of other bookings this worker is already on at an overlapping time. */
  clashes: string[];
}

export interface BookingTeam {
  durationMinutes: number | null;
  members: TeamMember[];
  candidates: TeamCandidate[];
  categories: string[];
}

export async function getBookingTeam(db: Db, reference: string): Promise<BookingTeam | null> {
  const [b] = await db.query<{ id: string; scheduled_date: string | null; scheduled_time: string | null; duration_minutes: number | null }>(
    `select id, to_char(scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(scheduled_time, 'HH24:MI') as scheduled_time, duration_minutes
       from bookings where reference = $1`,
    [reference],
  );
  if (!b) return null;
  const [members, employees, categories] = await Promise.all([
    db.query<TeamMember>(
      `select a.employee_id, e.name, e.phone_e164, a.is_lead from booking_assignments a join employees e on e.id = a.employee_id
        where a.booking_id = $1 and a.released_at is null order by a.is_lead desc, e.name`,
      [b.id],
    ),
    db.query<{ id: string; name: string; skills: string[] }>(`select id, name, skills from employees where active order by name`),
    bookingCategories(db, b.id),
  ]);
  const ids = employees.map((e) => e.id);
  const duration = b.duration_minutes ?? schedulingPolicy.defaultDurationMinutes;
  const [clashes, leave] =
    b.scheduled_date && b.scheduled_time
      ? await Promise.all([findClashes(db, b.id, ids, b.scheduled_date, b.scheduled_time, duration), findOnLeave(db, ids, b.scheduled_date)])
      : [[], []];
  const candidates = employees.map((e) => ({
    id: e.id,
    name: e.name,
    skills: e.skills,
    missingSkills: categories.filter((c) => !e.skills.includes(c)),
    onLeave: leave.some((l) => l.employee_id === e.id),
    clashes: clashes.filter((c) => c.employee_id === e.id).map((c) => c.reference),
  }));
  return { durationMinutes: b.duration_minutes, members, candidates, categories };
}

export interface SetTeamInput {
  reference: string;
  employeeIds: string[];
  leadId?: string | null;
  durationMinutes: number;
  /** The status the admin saw; refused if it changed meanwhile. */
  expectedStatus: BookingStatus;
}

/**
 * Replace a booking's team. Confirmed → "Petugas ditugaskan" when the first worker
 * is added; back to "Dikonfirmasi" when the last one is removed.
 */
export async function setBookingTeam(db: Db, actor: Staff, input: SetTeamInput): Promise<void> {
  if (!can(actor.role, "manage_team")) throw new WorkflowError("Anda tidak punya akses menugaskan tim");
  const ids = [...new Set(input.employeeIds)];
  if (ids.length > 10) throw new WorkflowError("Maksimal 10 petugas per booking");
  const { minDurationMinutes: min, maxDurationMinutes: max } = schedulingPolicy;
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < min || input.durationMinutes > max) {
    throw new WorkflowError(`Perkiraan durasi harus ${min / 60}–${max / 60} jam`);
  }
  const leadId = ids.length ? (input.leadId && ids.includes(input.leadId) ? input.leadId : ids[0]!) : null;

  try {
    await db.transaction(async (tx) => {
      const [b] = await tx.query<{ id: string; status: BookingStatus; scheduled_date: string | null; scheduled_time: string | null; duration_minutes: number | null }>(
        `select id, status, to_char(scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(scheduled_time, 'HH24:MI') as scheduled_time, duration_minutes
           from bookings where reference = $1 for update`,
        [input.reference],
      );
      if (!b) throw new WorkflowError("Booking tidak ditemukan");
      if (b.status !== input.expectedStatus) {
        throw new WorkflowError(`Status sudah diubah orang lain menjadi "${bookingStatusLabels[b.status]}". Muat ulang halaman.`);
      }
      if (!ASSIGNABLE.includes(b.status)) throw new WorkflowError("Tim hanya bisa ditugaskan setelah booking dikonfirmasi");
      if (!b.scheduled_date || !b.scheduled_time) throw new WorkflowError("Isi tanggal dan jam kunjungan dulu");

      if (ids.length) {
        const found = await tx.query<{ id: string; name: string; active: boolean }>(`select id, name, active from employees where id = any($1::uuid[])`, [ids]);
        if (found.length !== ids.length) throw new WorkflowError("Petugas tidak ditemukan. Muat ulang halaman.");
        const current = await tx.query<{ employee_id: string }>(
          `select employee_id from booking_assignments where booking_id = $1 and released_at is null`,
          [b.id],
        );
        const inactive = found.filter((e) => !e.active && !current.some((c) => c.employee_id === e.id));
        if (inactive.length) throw new WorkflowError(`Petugas nonaktif: ${inactive.map((e) => e.name).join(", ")}`);
        const leave = await findOnLeave(tx, ids, b.scheduled_date);
        if (leave.length) throw new WorkflowError(`Sedang cuti/libur pada tanggal itu: ${leave.map((l) => l.name).join(", ")}`);
        const clashes = await findClashes(tx, b.id, ids, b.scheduled_date, b.scheduled_time, input.durationMinutes);
        if (clashes.length) throw new WorkflowError(clashMessage(clashes));
      }

      const before = await tx.query<{ employee_id: string; is_lead: boolean }>(
        `select employee_id, is_lead from booking_assignments where booking_id = $1 and released_at is null order by employee_id`,
        [b.id],
      );
      await tx.query(
        `update booking_assignments set released_at = now(), released_by = $3, release_reason = 'Dilepas dari tim'
          where booking_id = $1 and released_at is null and not (employee_id = any($2::uuid[]))`,
        [b.id, ids, actor.id],
      );
      // Remaining workers: new slot (duration may have changed) and lead flag.
      await tx.query(
        `update booking_assignments set slot = ${slotSql("$2", "$3", "$4")}, is_lead = (employee_id = $5::uuid)
          where booking_id = $1 and released_at is null`,
        [b.id, b.scheduled_date, b.scheduled_time, blockedMinutes(input.durationMinutes), leadId],
      );
      const kept = new Set(before.map((r) => r.employee_id));
      for (const id of ids.filter((x) => !kept.has(x))) {
        await tx.query(
          `insert into booking_assignments (booking_id, employee_id, is_lead, slot, assigned_by)
           values ($1, $2, $3, ${slotSql("$4", "$5", "$6")}, $7)`,
          [b.id, id, id === leadId, b.scheduled_date, b.scheduled_time, blockedMinutes(input.durationMinutes), actor.id],
        );
      }
      await tx.query(`update bookings set duration_minutes = $2 where id = $1`, [b.id, input.durationMinutes]);

      const nextStatus: BookingStatus | null =
        ids.length && b.status === "confirmed" ? "assigned" : !ids.length && b.status === "assigned" ? "confirmed" : null;
      if (nextStatus) {
        await tx.query(`update bookings set status = $2 where id = $1`, [b.id, nextStatus]);
        await tx.query(`insert into booking_status_history (booking_id, from_status, to_status, changed_by, reason) values ($1, $2, $3, $4, $5)`, [
          b.id,
          b.status,
          nextStatus,
          actor.id,
          ids.length ? "Tim ditugaskan" : "Semua petugas dilepas",
        ]);
      }
      await writeAudit(tx, {
        actor: actor.id,
        action: "booking.team",
        entity: "booking",
        entityId: input.reference,
        before: { team: before, duration_minutes: b.duration_minutes, status: b.status },
        after: { team: ids.map((id) => ({ employee_id: id, is_lead: id === leadId })), duration_minutes: input.durationMinutes, status: nextStatus ?? b.status },
      });
    });
  } catch (err) {
    if (isOverlapViolation(err)) throw new WorkflowError(OVERLAP_RACE_MESSAGE);
    throw err;
  }
}

/** Free every active assignment of a booking (used when it is cancelled). */
export async function releaseAssignments(tx: Db, bookingId: string, actorId: string, reason: string): Promise<number> {
  const rows = await tx.query(
    `update booking_assignments set released_at = now(), released_by = $2, release_reason = $3
      where booking_id = $1 and released_at is null returning id`,
    [bookingId, actorId, reason],
  );
  return rows.length;
}

/**
 * Move a booking's active assignments to a new visit date/time. Refuses with a
 * clear message when a worker is on leave or already busy at the new time.
 */
export async function rescheduleAssignments(tx: Db, bookingId: string, date: string, time: string): Promise<void> {
  const members = await tx.query<{ employee_id: string }>(`select employee_id from booking_assignments where booking_id = $1 and released_at is null`, [bookingId]);
  if (!members.length) return;
  const [b] = await tx.query<{ duration_minutes: number | null }>(`select duration_minutes from bookings where id = $1`, [bookingId]);
  const duration = b?.duration_minutes ?? schedulingPolicy.defaultDurationMinutes;
  const ids = members.map((m) => m.employee_id);
  const leave = await findOnLeave(tx, ids, date);
  if (leave.length) throw new WorkflowError(`Tidak bisa pindah jadwal, petugas cuti/libur: ${leave.map((l) => l.name).join(", ")}. Ubah tim dulu.`);
  const clashes = await findClashes(tx, bookingId, ids, date, time, duration);
  if (clashes.length) throw new WorkflowError(`Tidak bisa pindah jadwal. ${clashMessage(clashes)} Ubah tim dulu.`);
  await tx.query(`update booking_assignments set slot = ${slotSql("$2", "$3", "$4")} where booking_id = $1 and released_at is null`, [
    bookingId,
    date,
    time,
    blockedMinutes(duration),
  ]);
}

export async function activeAssignmentCount(tx: Db, bookingId: string): Promise<number> {
  const [r] = await tx.query<{ n: number }>(`select count(*)::int as n from booking_assignments where booking_id = $1 and released_at is null`, [bookingId]);
  return r?.n ?? 0;
}

export interface ScheduleEntry {
  reference: string;
  status: BookingStatus;
  scheduled_date: string;
  scheduled_time: string | null;
  duration_minutes: number | null;
  customer_name: string | null;
  area: string | null;
  items_summary: string | null;
  team: { employee_id: string; name: string; is_lead: boolean }[];
}

/** Bookings with a visit date in the 7 days from `start` (cancelled and drafts left out). */
export async function getWeekSchedule(db: Db, start: string, employeeId?: string): Promise<ScheduleEntry[]> {
  if (!DATE_RE.test(start)) throw new WorkflowError("Tanggal tidak valid");
  const rows = await db.query<ScheduleEntry>(
    `select b.reference, b.status, to_char(b.scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(b.scheduled_time, 'HH24:MI') as scheduled_time,
            b.duration_minutes, b.customer_name, b.area,
            (select string_agg(i.label || ' ×' || trim(trailing '.' from trim(trailing '0' from i.quantity::text)), ', ' order by i.position)
               from booking_items i where i.booking_id = b.id) as items_summary,
            coalesce((select json_agg(json_build_object('employee_id', a.employee_id, 'name', e.name, 'is_lead', a.is_lead) order by a.is_lead desc, e.name)
                        from booking_assignments a join employees e on e.id = a.employee_id
                       where a.booking_id = b.id and a.released_at is null), '[]'::json) as team
       from bookings b
      where b.scheduled_date between $1::date and $2::date and b.status not in ('cancelled', 'draft')
        and ($3::uuid is null or exists (select 1 from booking_assignments a where a.booking_id = b.id and a.released_at is null and a.employee_id = $3::uuid))
      order by b.scheduled_date, b.scheduled_time nulls last, b.reference`,
    [start, addDays(start, 6), employeeId ?? null],
  );
  return rows.map((r) => ({ ...r, team: typeof r.team === "string" ? JSON.parse(r.team) : r.team }));
}
