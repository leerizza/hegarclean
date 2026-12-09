/** Admin queries and status changes for booking requests. */
import type { Db } from "../db-types";
import { OVERLAP_RACE_MESSAGE, activeAssignmentCount, isOverlapViolation, releaseAssignments, rescheduleAssignments } from "./assignments";
import { writeAudit } from "./audit";
import { loadConfirmationState } from "./booking-finance";
import { evaluateConfirmation } from "./confirmation";
import type { Staff } from "./staff";
import {
  WorkflowError,
  bookingNeedsSchedule,
  bookingReasonRequired,
  bookingStatusLabels,
  can,
  nextBookingStatuses,
  type BookingStatus,
} from "./workflow";

export const PAGE_SIZE = 25;

export interface BookingFilters {
  status?: BookingStatus;
  q?: string;
  /** Visit date range (YYYY-MM-DD), inclusive. */
  from?: string;
  to?: string;
  page?: number;
}

export interface BookingListRow {
  id: string;
  reference: string;
  status: BookingStatus;
  customer_name: string | null;
  phone_e164: string | null;
  area: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  estimated_total: number;
  created_at: string;
  items_summary: string | null;
}

/** "0812-3456" / "+62 812" → digits as stored (62…), so admins can search the way they type numbers. */
export function phoneSearchDigits(q: string): string | null {
  const digits = q.replace(/[^\d]/g, "");
  if (digits.length < 4 || /[a-z]/i.test(q)) return null;
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function listBookings(db: Db, f: BookingFilters): Promise<{ rows: BookingListRow[]; total: number; page: number }> {
  const where: string[] = [];
  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (f.status) where.push(`b.status = ${p(f.status)}`);
  if (f.from && DATE.test(f.from)) where.push(`b.scheduled_date >= ${p(f.from)}::date`);
  if (f.to && DATE.test(f.to)) where.push(`b.scheduled_date <= ${p(f.to)}::date`);
  const q = f.q?.trim().slice(0, 80);
  if (q) {
    const digits = phoneSearchDigits(q);
    const like = p(`%${q.replace(/[%_\\]/g, "\\$&")}%`);
    where.push(
      `(b.reference ilike ${like} or b.customer_name ilike ${like} or b.area ilike ${like}${digits ? ` or b.phone_e164 like ${p(`%${digits}%`)}` : ""})`,
    );
  }
  const whereSql = where.length ? `where ${where.join(" and ")}` : "";
  const page = Math.max(1, Math.floor(f.page ?? 1));
  // Count and page rows are independent: run them side by side instead of one after the other.
  const [[count], rows] = await Promise.all([
    db.query<{ n: number }>(`select count(*)::int as n from bookings b ${whereSql}`, params),
    db.query<BookingListRow>(
      `select b.id, b.reference, b.status, b.customer_name, b.phone_e164, b.area,
            to_char(b.scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(b.scheduled_time, 'HH24:MI') as scheduled_time,
            b.estimated_total::float8 as estimated_total, b.created_at,
            (select string_agg(i.label || ' ×' || trim(trailing '.' from trim(trailing '0' from i.quantity::text)), ', ' order by i.position)
               from booking_items i where i.booking_id = b.id) as items_summary
       from bookings b ${whereSql}
      order by b.created_at desc
      limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`,
      params,
    ),
  ]);
  return { rows, total: count?.n ?? 0, page };
}

export async function bookingStatusCounts(db: Db): Promise<Record<string, number>> {
  const rows = await db.query<{ status: string; n: number }>(`select status, count(*)::int as n from bookings group by status`);
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

export interface BookingDetail {
  booking: BookingListRow & {
    address: string | null;
    service_subtotal: number;
    discount: number;
    surcharge_total: number;
    transport_status: string;
    transport_fee: number | null;
    minimum_order_required: number;
    pricing_snapshot: Record<string, unknown>;
    acquisition: Record<string, string> | null;
    updated_at: string;
  };
  items: { label: string; service_name: string; unit: string | null; quantity: number; unit_price: number; line_total: number }[];
  history: { from_status: BookingStatus | null; to_status: BookingStatus; changed_by: string; changed_by_name: string | null; reason: string | null; changed_at: string }[];
}

export async function getBookingDetail(db: Db, reference: string): Promise<BookingDetail | null> {
  const [booking] = await db.query<BookingDetail["booking"]>(
    `select b.id, b.reference, b.status, b.customer_name, b.phone_e164, b.area, b.address,
            to_char(b.scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(b.scheduled_time, 'HH24:MI') as scheduled_time,
            b.service_subtotal::float8 as service_subtotal, b.discount::float8 as discount, b.surcharge_total::float8 as surcharge_total,
            b.transport_status, b.transport_fee::float8 as transport_fee, b.estimated_total::float8 as estimated_total,
            b.minimum_order_required::float8 as minimum_order_required, b.pricing_snapshot, b.acquisition,
            b.created_at, b.updated_at, null as items_summary
       from bookings b where b.reference = $1`,
    [reference],
  );
  if (!booking) return null;
  const items = await db.query<BookingDetail["items"][number]>(
    `select label, service_name, unit, quantity::float8 as quantity, unit_price::float8 as unit_price, line_total::float8 as line_total
       from booking_items where booking_id = $1 order by position`,
    [booking.id],
  );
  const history = await db.query<BookingDetail["history"][number]>(
    `select h.from_status, h.to_status, h.changed_by, s.name as changed_by_name, h.reason, h.changed_at
       from booking_status_history h left join staff_members s on s.id::text = h.changed_by
      where h.booking_id = $1 order by h.changed_at, h.id`,
    [booking.id],
  );
  return { booking, items, history };
}

export { WorkflowError };

export interface ChangeBookingStatusInput {
  reference: string;
  to: BookingStatus;
  reason?: string | null;
  /** Agreed visit date/time; required for confirmed/assigned/in_progress unless already set. */
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  /** The status the admin saw; the change is refused if someone else changed it meanwhile. */
  expectedStatus: BookingStatus;
}

export async function changeBookingStatus(db: Db, actor: Staff, input: ChangeBookingStatusInput): Promise<void> {
  if (!can(actor.role, "update_bookings")) throw new WorkflowError("Anda tidak punya akses mengubah booking");
  const reason = input.reason?.trim() || null;
  if (reason && reason.length > 1000) throw new WorkflowError("Catatan maksimal 1000 karakter");
  const date = input.scheduledDate?.trim() || null;
  const time = input.scheduledTime?.trim() || null;
  if (date && !DATE.test(date)) throw new WorkflowError("Tanggal tidak valid");
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new WorkflowError("Jam tidak valid");

  try {
    await changeStatusTx(db, actor, input, { reason, date, time });
  } catch (err) {
    if (isOverlapViolation(err)) throw new WorkflowError(OVERLAP_RACE_MESSAGE);
    throw err;
  }
}

async function changeStatusTx(
  db: Db,
  actor: Staff,
  input: ChangeBookingStatusInput,
  { reason, date, time }: { reason: string | null; date: string | null; time: string | null },
): Promise<void> {
  await db.transaction(async (tx) => {
    const [b] = await tx.query<{
      id: string;
      status: BookingStatus;
      scheduled_date: string | null;
      scheduled_time: string | null;
      agreed_total: number | null;
      down_payment_amount: number | null;
      down_payment_verified_at: Date | string | null;
    }>(
      `select id, status, to_char(scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(scheduled_time, 'HH24:MI') as scheduled_time,
              agreed_total::float8 as agreed_total, down_payment_amount::float8 as down_payment_amount, down_payment_verified_at
         from bookings where reference = $1 for update`,
      [input.reference],
    );
    if (!b) throw new WorkflowError("Booking tidak ditemukan");
    if (b.status !== input.expectedStatus) {
      throw new WorkflowError(`Status sudah diubah orang lain menjadi "${bookingStatusLabels[b.status]}". Muat ulang halaman.`);
    }
    if (!nextBookingStatuses(b.status).includes(input.to)) {
      throw new WorkflowError(`Tidak bisa mengubah "${bookingStatusLabels[b.status]}" menjadi "${bookingStatusLabels[input.to]}"`);
    }
    if (bookingReasonRequired(b.status, input.to) && !reason) throw new WorkflowError("Alasan wajib diisi");
    const newDate = date ?? b.scheduled_date;
    const newTime = time ?? b.scheduled_time;
    if (bookingNeedsSchedule(input.to) && !newDate) throw new WorkflowError("Isi tanggal kunjungan yang disepakati");
    if (input.to === "assigned" && (await activeAssignmentCount(tx, b.id)) === 0) {
      throw new WorkflowError("Pilih petugas di panel Tim & jadwal; status berubah otomatis setelah tim disimpan");
    }

    // Confirmation locks the schedule: agreed total, verified 50% DP, complete HPP and margin (or owner approval) first.
    let confirmation: Record<string, unknown> | null = null;
    if (input.to === "confirmed") {
      const ev = evaluateConfirmation(await loadConfirmationState(tx, b, newDate));
      if (!ev.ok) throw new WorkflowError(`Belum bisa dikonfirmasi: ${ev.issues.map((i) => i.message).join(" ")}`);
      confirmation = {
        agreed_total: b.agreed_total,
        down_payment_amount: b.down_payment_amount,
        required_down_payment: ev.requiredDownPayment,
        total_hpp: ev.profitability!.totalHpp,
        margin_bps: ev.profitability!.contributionMarginBps,
        margin_owner_approved: ev.marginApproved,
      };
    }

    // The team follows the booking: freed on cancel, moved when the visit date/time changes.
    let released = 0;
    if (input.to === "cancelled") released = await releaseAssignments(tx, b.id, actor.id, "Booking dibatalkan");
    else if (newDate && newTime && (newDate !== b.scheduled_date || newTime !== b.scheduled_time)) {
      await rescheduleAssignments(tx, b.id, newDate, newTime);
    }

    await tx.query(
      `update bookings set status = $2, scheduled_date = $3::date, scheduled_time = $4::time,
              confirmed_at = case when $5 then now() else confirmed_at end
        where id = $1`,
      [b.id, input.to, newDate, newTime, input.to === "confirmed"],
    );
    await tx.query(
      `insert into booking_status_history (booking_id, from_status, to_status, changed_by, reason) values ($1, $2, $3, $4, $5)`,
      [b.id, b.status, input.to, actor.id, reason],
    );
    await writeAudit(tx, {
      actor: actor.id,
      action: "booking.status",
      entity: "booking",
      entityId: input.reference,
      before: { status: b.status, scheduled_date: b.scheduled_date, scheduled_time: b.scheduled_time },
      after: {
        status: input.to,
        scheduled_date: newDate,
        scheduled_time: newTime,
        ...(confirmation ? { confirmation } : {}),
        ...(released ? { released_assignments: released } : {}),
      },
      reason,
    });
  });
}

/**
 * Move the visit of a booking whose schedule is locked (confirmed / assigned /
 * in progress) without changing its status. The team moves with it, or the
 * change is refused when a worker is on leave or busy at the new time.
 */
export async function rescheduleBooking(
  db: Db,
  actor: Staff,
  input: { reference: string; scheduledDate: string; scheduledTime: string; reason: string; expectedStatus: BookingStatus },
): Promise<void> {
  if (!can(actor.role, "update_bookings")) throw new WorkflowError("Anda tidak punya akses mengubah booking");
  const date = input.scheduledDate.trim();
  const time = input.scheduledTime.trim();
  const reason = input.reason.trim();
  if (!DATE.test(date)) throw new WorkflowError("Isi tanggal kunjungan yang baru");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new WorkflowError("Isi jam kunjungan yang baru");
  if (!reason) throw new WorkflowError("Alasan pindah jadwal wajib diisi");
  if (reason.length > 1000) throw new WorkflowError("Catatan maksimal 1000 karakter");
  try {
    await db.transaction(async (tx) => {
      const [b] = await tx.query<{ id: string; status: BookingStatus; scheduled_date: string | null; scheduled_time: string | null }>(
        `select id, status, to_char(scheduled_date, 'YYYY-MM-DD') as scheduled_date, to_char(scheduled_time, 'HH24:MI') as scheduled_time
           from bookings where reference = $1 for update`,
        [input.reference],
      );
      if (!b) throw new WorkflowError("Booking tidak ditemukan");
      if (b.status !== input.expectedStatus) {
        throw new WorkflowError(`Status sudah diubah orang lain menjadi "${bookingStatusLabels[b.status]}". Muat ulang halaman.`);
      }
      if (!["confirmed", "assigned", "in_progress"].includes(b.status)) {
        throw new WorkflowError("Untuk booking yang belum dikonfirmasi, ubah tanggal lewat form status");
      }
      if (date === b.scheduled_date && time === b.scheduled_time) throw new WorkflowError("Tanggal dan jam masih sama");
      await rescheduleAssignments(tx, b.id, date, time);
      await tx.query(`update bookings set scheduled_date = $2::date, scheduled_time = $3::time where id = $1`, [b.id, date, time]);
      const note = `Jadwal dipindah dari ${b.scheduled_date ?? "-"} ${b.scheduled_time ?? ""} ke ${date} ${time}. ${reason}`;
      await tx.query(`insert into booking_status_history (booking_id, from_status, to_status, changed_by, reason) values ($1, $2, $2, $3, $4)`, [
        b.id,
        b.status,
        actor.id,
        note,
      ]);
      await writeAudit(tx, {
        actor: actor.id,
        action: "booking.reschedule",
        entity: "booking",
        entityId: input.reference,
        before: { scheduled_date: b.scheduled_date, scheduled_time: b.scheduled_time },
        after: { scheduled_date: date, scheduled_time: time },
        reason,
      });
    });
  } catch (err) {
    if (isOverlapViolation(err)) throw new WorkflowError(OVERLAP_RACE_MESSAGE);
    throw err;
  }
}
