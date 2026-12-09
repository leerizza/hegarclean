/**
 * Agreed total, down payment, HPP and owner margin approvals for one booking.
 * Internal only: callers must check `view_finance` before showing any of it.
 */
import { formatRupiah } from "@/lib/money";
import type { Rupiah } from "@/lib/types";
import type { Db } from "../db-types";
import { writeAudit } from "./audit";
import {
  bookingCostsSchema,
  evaluateConfirmation,
  formatMargin,
  TARGET_MARGIN_BPS,
  type BookingCosts,
  type ConfirmationEvaluation,
  type ConfirmationState,
  type MarginApproval,
} from "./confirmation";
import type { Staff } from "./staff";
import { BOOKING_FINANCE_EDITABLE, bookingStatusLabels, can, WorkflowError, type BookingStatus } from "./workflow";

const MAX_TOTAL: Rupiah = 1_000_000_000;

export interface BookingFinance {
  estimatedTotal: Rupiah;
  agreedTotal: Rupiah | null;
  agreedTotalSetByName: string | null;
  agreedTotalSetAt: string | null;
  downPaymentAmount: Rupiah | null;
  downPaymentVerifiedByName: string | null;
  downPaymentVerifiedAt: string | null;
  costs: BookingCosts | null;
  approval: MarginApproval | null;
  evaluation: ConfirmationEvaluation;
}

interface BookingFinanceRow {
  id: string;
  status: BookingStatus;
  scheduled_date: string | null;
  estimated_total: number;
  agreed_total: number | null;
  agreed_total_set_by_name: string | null;
  agreed_total_set_at: Date | string | null;
  down_payment_amount: number | null;
  down_payment_verified_by_name: string | null;
  down_payment_verified_at: Date | string | null;
}

interface CostsRow {
  compensation: BookingCosts["compensation"] | string;
  transport: number;
  fuel: number;
  parking: number;
  toll: number;
  materials: number;
  equipment_depreciation: number;
  payment_fee_bps: number;
  payment_fee_fixed: number;
  other: number;
}

const iso = (v: Date | string | null): string | null => (v ? new Date(v).toISOString() : null);

async function lockBooking(tx: Db, reference: string): Promise<BookingFinanceRow> {
  const [b] = await tx.query<BookingFinanceRow>(
    `select b.id, b.status, to_char(b.scheduled_date, 'YYYY-MM-DD') as scheduled_date, b.estimated_total::float8 as estimated_total,
            b.agreed_total::float8 as agreed_total, null as agreed_total_set_by_name, b.agreed_total_set_at,
            b.down_payment_amount::float8 as down_payment_amount, null as down_payment_verified_by_name, b.down_payment_verified_at
       from bookings b where b.reference = $1 for update`,
    [reference],
  );
  if (!b) throw new WorkflowError("Booking tidak ditemukan");
  return b;
}

function assertEditable(b: BookingFinanceRow): void {
  if (!BOOKING_FINANCE_EDITABLE.includes(b.status)) {
    throw new WorkflowError(
      `Total, DP dan HPP terkunci karena status "${bookingStatusLabels[b.status]}". Batalkan lalu buka kembali booking jika perlu diubah.`,
    );
  }
}

function assertCanEdit(actor: Staff): void {
  if (!can(actor.role, "update_bookings") || !can(actor.role, "view_finance")) {
    throw new WorkflowError("Anda tidak punya akses mengubah data pembayaran booking");
  }
}

async function loadCosts(tx: Db, bookingId: string): Promise<BookingCosts | null> {
  const [c] = await tx.query<CostsRow>(
    `select compensation, transport::float8 as transport, fuel::float8 as fuel, parking::float8 as parking, toll::float8 as toll,
            materials::float8 as materials, equipment_depreciation::float8 as equipment_depreciation, payment_fee_bps,
            payment_fee_fixed::float8 as payment_fee_fixed, other::float8 as other
       from booking_costs where booking_id = $1`,
    [bookingId],
  );
  if (!c) return null;
  return {
    compensation: typeof c.compensation === "string" ? JSON.parse(c.compensation) : c.compensation,
    transport: c.transport,
    fuel: c.fuel,
    parking: c.parking,
    toll: c.toll,
    materials: c.materials,
    equipmentDepreciation: c.equipment_depreciation,
    paymentFeeBps: c.payment_fee_bps,
    paymentFeeFixed: c.payment_fee_fixed,
    other: c.other,
  };
}

async function loadApproval(tx: Db, bookingId: string): Promise<MarginApproval | null> {
  const [a] = await tx.query<{
    approved_by: string;
    approved_by_name: string | null;
    reason: string;
    agreed_total: number;
    total_hpp: number;
    margin_bps: number | null;
    approved_at: Date | string;
  }>(
    `select a.approved_by, s.name as approved_by_name, a.reason, a.agreed_total::float8 as agreed_total, a.total_hpp::float8 as total_hpp,
            a.margin_bps, a.approved_at
       from booking_margin_approvals a left join staff_members s on s.id::text = a.approved_by
      where a.booking_id = $1 order by a.approved_at desc, a.id desc limit 1`,
    [bookingId],
  );
  if (!a) return null;
  return {
    approvedBy: a.approved_by,
    approvedByName: a.approved_by_name,
    reason: a.reason,
    agreedTotal: a.agreed_total,
    totalHpp: a.total_hpp,
    marginBps: a.margin_bps,
    approvedAt: iso(a.approved_at)!,
  };
}

/** Everything the confirmation gate needs, read inside the caller's transaction. */
export async function loadConfirmationState(
  tx: Db,
  b: { id: string; agreed_total: number | null; down_payment_amount: number | null; down_payment_verified_at: Date | string | null },
  scheduledDate: string | null,
): Promise<ConfirmationState> {
  return {
    scheduledDate,
    agreedTotal: b.agreed_total,
    downPaymentAmount: b.down_payment_amount,
    downPaymentVerifiedAt: iso(b.down_payment_verified_at),
    costs: await loadCosts(tx, b.id),
    approval: await loadApproval(tx, b.id),
  };
}

export async function getBookingFinance(db: Db, reference: string): Promise<BookingFinance | null> {
  const [b] = await db.query<BookingFinanceRow>(
    `select b.id, b.status, to_char(b.scheduled_date, 'YYYY-MM-DD') as scheduled_date, b.estimated_total::float8 as estimated_total,
            b.agreed_total::float8 as agreed_total, sa.name as agreed_total_set_by_name, b.agreed_total_set_at,
            b.down_payment_amount::float8 as down_payment_amount, sd.name as down_payment_verified_by_name, b.down_payment_verified_at
       from bookings b
       left join staff_members sa on sa.id::text = b.agreed_total_set_by
       left join staff_members sd on sd.id::text = b.down_payment_verified_by
      where b.reference = $1`,
    [reference],
  );
  if (!b) return null;
  const state = await loadConfirmationState(db, b, b.scheduled_date);
  return {
    estimatedTotal: b.estimated_total,
    agreedTotal: b.agreed_total,
    agreedTotalSetByName: b.agreed_total_set_by_name,
    agreedTotalSetAt: iso(b.agreed_total_set_at),
    downPaymentAmount: b.down_payment_amount,
    downPaymentVerifiedByName: b.down_payment_verified_by_name,
    downPaymentVerifiedAt: iso(b.down_payment_verified_at),
    costs: state.costs,
    approval: state.approval,
    evaluation: evaluateConfirmation(state),
  };
}

function parseRupiah(v: unknown, label: string): Rupiah {
  const n = typeof v === "string" ? Number(v.replace(/[.\s]/g, "").replace(/^Rp/i, "")) : Number(v);
  if (!Number.isSafeInteger(n) || n <= 0) throw new WorkflowError(`${label} harus Rupiah bulat lebih dari 0`);
  if (n > MAX_TOTAL) throw new WorkflowError(`${label} terlalu besar`);
  return n;
}

/** Record the final total agreed with the customer. The website estimate stays unchanged. */
export async function setAgreedTotal(db: Db, actor: Staff, input: { reference: string; agreedTotal: unknown }): Promise<void> {
  assertCanEdit(actor);
  const total = parseRupiah(input.agreedTotal, "Total akhir");
  await db.transaction(async (tx) => {
    const b = await lockBooking(tx, input.reference);
    assertEditable(b);
    await tx.query(`update bookings set agreed_total = $2, agreed_total_set_by = $3, agreed_total_set_at = now() where id = $1`, [
      b.id,
      total,
      actor.id,
    ]);
    await writeAudit(tx, {
      actor: actor.id,
      action: "booking.agreed_total",
      entity: "booking",
      entityId: input.reference,
      before: { agreed_total: b.agreed_total, estimated_total: b.estimated_total },
      after: { agreed_total: total },
    });
  });
}

/** Staff confirm that the down payment has arrived. Who and when are stored with the amount. */
export async function recordDownPayment(db: Db, actor: Staff, input: { reference: string; amount: unknown }): Promise<void> {
  assertCanEdit(actor);
  const amount = parseRupiah(input.amount, "Nominal DP");
  await db.transaction(async (tx) => {
    const b = await lockBooking(tx, input.reference);
    assertEditable(b);
    if (!b.agreed_total) throw new WorkflowError("Isi total akhir yang disepakati sebelum mencatat DP.");
    if (amount > b.agreed_total) {
      throw new WorkflowError(`Nominal DP ${formatRupiah(amount)} lebih besar dari total akhir ${formatRupiah(b.agreed_total)}.`);
    }
    await tx.query(
      `update bookings set down_payment_amount = $2, down_payment_verified_by = $3, down_payment_verified_at = now() where id = $1`,
      [b.id, amount, actor.id],
    );
    await writeAudit(tx, {
      actor: actor.id,
      action: "booking.down_payment",
      entity: "booking",
      entityId: input.reference,
      before: { down_payment_amount: b.down_payment_amount, down_payment_verified_at: iso(b.down_payment_verified_at) },
      after: { down_payment_amount: amount, agreed_total: b.agreed_total },
    });
  });
}

export async function saveBookingCosts(db: Db, actor: Staff, input: { reference: string; costs: unknown }): Promise<void> {
  assertCanEdit(actor);
  const parsed = bookingCostsSchema.safeParse(input.costs);
  if (!parsed.success) throw new WorkflowError([...new Set(parsed.error.issues.map((i) => i.message))].join(". "));
  const c = parsed.data;
  await db.transaction(async (tx) => {
    const b = await lockBooking(tx, input.reference);
    assertEditable(b);
    const before = await loadCosts(tx, b.id);
    await tx.query(
      `insert into booking_costs (booking_id, compensation, transport, fuel, parking, toll, materials, equipment_depreciation,
                                  payment_fee_bps, payment_fee_fixed, other, updated_by, updated_at)
       values ($1, $2::jsonb, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now())
       on conflict (booking_id) do update set
         compensation = excluded.compensation, transport = excluded.transport, fuel = excluded.fuel, parking = excluded.parking,
         toll = excluded.toll, materials = excluded.materials, equipment_depreciation = excluded.equipment_depreciation,
         payment_fee_bps = excluded.payment_fee_bps, payment_fee_fixed = excluded.payment_fee_fixed, other = excluded.other,
         updated_by = excluded.updated_by, updated_at = now()`,
      [
        b.id,
        JSON.stringify(c.compensation),
        c.transport,
        c.fuel,
        c.parking,
        c.toll,
        c.materials,
        c.equipmentDepreciation,
        c.paymentFeeBps,
        c.paymentFeeFixed,
        c.other,
        actor.id,
      ],
    );
    await writeAudit(tx, { actor: actor.id, action: "booking.costs", entity: "booking", entityId: input.reference, before, after: c });
  });
}

/** Owner approves a margin below target, for the current agreed total and HPP only. */
export async function approveLowMargin(db: Db, actor: Staff, input: { reference: string; reason: string }): Promise<void> {
  if (!can(actor.role, "approve_margin")) throw new WorkflowError("Hanya owner yang dapat menyetujui margin di bawah target");
  const reason = input.reason.trim();
  if (reason.length < 5) throw new WorkflowError("Tulis alasan persetujuan (minimal 5 karakter)");
  if (reason.length > 1000) throw new WorkflowError("Alasan maksimal 1000 karakter");
  await db.transaction(async (tx) => {
    const b = await lockBooking(tx, input.reference);
    assertEditable(b);
    const state = await loadConfirmationState(tx, b, b.scheduled_date);
    const ev = evaluateConfirmation(state);
    if (!state.agreedTotal || !state.costs || !ev.profitability) {
      throw new WorkflowError("Isi total akhir dan HPP dulu supaya margin bisa dihitung.");
    }
    if (ev.profitability.meetsTarget) throw new WorkflowError("Margin sudah memenuhi target; persetujuan owner tidak diperlukan.");
    if (ev.marginApproved) throw new WorkflowError("Margin ini sudah disetujui untuk total dan HPP yang sama.");
    const p = ev.profitability;
    await tx.query(
      `insert into booking_margin_approvals (booking_id, approved_by, reason, agreed_total, total_hpp, margin_bps, target_margin_bps)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [b.id, actor.id, reason, state.agreedTotal, p.totalHpp, p.contributionMarginBps, TARGET_MARGIN_BPS],
    );
    await writeAudit(tx, {
      actor: actor.id,
      action: "booking.margin_approval",
      entity: "booking",
      entityId: input.reference,
      after: {
        agreed_total: state.agreedTotal,
        total_hpp: p.totalHpp,
        margin_bps: p.contributionMarginBps,
        margin: formatMargin(p.contributionMarginBps),
        target_margin_bps: TARGET_MARGIN_BPS,
      },
      reason,
    });
  });
}
