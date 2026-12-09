/**
 * Booking confirmation gate (owner decision D15 + price list §16).
 *
 * A booking may become "confirmed" only when:
 *   1. the visit date is agreed,
 *   2. the final agreed total (integer IDR) is recorded,
 *   3. a down payment of at least 50% of that total has been verified by staff,
 *   4. direct costs (HPP incl. agreed team compensation) are complete, and
 *   5. the contribution margin meets the 40% target, or the owner approved the
 *      exception for exactly this total and HPP.
 *
 * Pure functions, so the rules are unit-testable and shared by the server
 * action and the admin page. HPP, compensation and margins are internal only.
 */
import { z } from "zod";
import { paymentPolicy, profitabilityPolicy } from "@/config/rules";
import { BPS_DENOMINATOR, ceilDiv, formatRupiah } from "@/lib/money";
import { evaluateProfitability, type CompensationModel, type DirectCostInput, type ProfitabilityResult } from "@/lib/pricing/profitability";
import type { BasisPoints, Rupiah } from "@/lib/types";

export const TARGET_MARGIN_BPS: BasisPoints = profitabilityPolicy.targetContributionMarginBps;

/** Smallest down payment that confirms a booking: 50% of the agreed total, rounded up to whole Rupiah. */
export function requiredDownPayment(agreedTotal: Rupiah, bps: BasisPoints = paymentPolicy.downPaymentBps): Rupiah {
  return ceilDiv(agreedTotal * bps, BPS_DENOMINATOR);
}

export interface BookingCosts {
  compensation: CompensationModel;
  transport: Rupiah;
  fuel: Rupiah;
  parking: Rupiah;
  toll: Rupiah;
  materials: Rupiah;
  equipmentDepreciation: Rupiah;
  paymentFeeBps: BasisPoints;
  paymentFeeFixed: Rupiah;
  other: Rupiah;
}

export function toDirectCostInput(c: BookingCosts): DirectCostInput {
  return {
    compensation: c.compensation,
    transport: c.transport,
    fuel: c.fuel,
    parking: c.parking,
    toll: c.toll,
    materials: c.materials,
    equipmentDepreciation: c.equipmentDepreciation,
    paymentFee: { bps: c.paymentFeeBps, fixed: c.paymentFeeFixed },
    other: c.other,
  };
}

const rupiahInt = (label: string) =>
  z
    .number({ message: `${label} harus berupa angka` })
    .int(`${label} harus Rupiah bulat`)
    .min(0, `${label} tidak boleh negatif`)
    .max(1_000_000_000, `${label} terlalu besar`);
const positiveCount = (label: string) => z.number().int(`${label} harus bilangan bulat`).min(1, `${label} minimal 1`).max(50, `${label} terlalu besar`);
const bps = (label: string) => z.number().int().min(0, `${label} tidak boleh negatif`).max(BPS_DENOMINATOR, `${label} maksimal 100%`);

/** Compensation must be a real, positive amount: zero pay is treated as "not filled in yet". */
export const compensationSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("fixed_per_job"), amount: rupiahInt("Upah per pekerjaan").min(1, "Isi upah petugas"), workers: positiveCount("Jumlah petugas") }),
  z.object({ type: z.literal("percentage"), bps: bps("Komisi").min(1, "Isi persentase komisi") }),
  z.object({
    type: z.literal("hourly"),
    ratePerHour: rupiahInt("Upah per jam").min(1, "Isi upah per jam"),
    hours: z.number().positive("Isi jumlah jam").max(24, "Jam terlalu besar"),
    workers: positiveCount("Jumlah petugas"),
  }),
  z.object({
    type: z.literal("daily"),
    ratePerDay: rupiahInt("Upah harian").min(1, "Isi upah harian"),
    days: positiveCount("Jumlah hari"),
    workers: positiveCount("Jumlah petugas"),
  }),
]);

export const bookingCostsSchema = z.object({
  compensation: compensationSchema,
  transport: rupiahInt("Transport"),
  fuel: rupiahInt("BBM"),
  parking: rupiahInt("Parkir"),
  toll: rupiahInt("Tol"),
  materials: rupiahInt("Bahan"),
  equipmentDepreciation: rupiahInt("Penyusutan alat"),
  paymentFeeBps: bps("Biaya pembayaran"),
  paymentFeeFixed: rupiahInt("Biaya pembayaran tetap"),
  other: rupiahInt("Biaya lain"),
});

export interface MarginApproval {
  approvedBy: string;
  approvedByName: string | null;
  reason: string;
  agreedTotal: Rupiah;
  totalHpp: Rupiah;
  marginBps: BasisPoints | null;
  approvedAt: string;
}

export interface ConfirmationState {
  scheduledDate: string | null;
  agreedTotal: Rupiah | null;
  downPaymentAmount: Rupiah | null;
  downPaymentVerifiedAt: string | null;
  costs: BookingCosts | null;
  /** Latest owner approval, if any. */
  approval: MarginApproval | null;
}

export type ConfirmationIssueCode =
  | "schedule_missing"
  | "agreed_total_missing"
  | "down_payment_missing"
  | "down_payment_insufficient"
  | "hpp_missing"
  | "margin_below_target";

export interface ConfirmationIssue {
  code: ConfirmationIssueCode;
  message: string;
}

export interface ConfirmationEvaluation {
  ok: boolean;
  issues: ConfirmationIssue[];
  requiredDownPayment: Rupiah | null;
  profitability: ProfitabilityResult | null;
  /** True when margin is below target and a valid owner approval covers the current total and HPP. */
  marginApproved: boolean;
}

export function formatMargin(bpsValue: BasisPoints | null): string {
  if (bpsValue === null) return "tidak terdefinisi";
  return `${(bpsValue / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
}

/** An approval only counts for the exact agreed total and HPP it was given for. */
export function approvalCovers(approval: MarginApproval | null, agreedTotal: Rupiah, totalHpp: Rupiah): boolean {
  return approval !== null && approval.agreedTotal === agreedTotal && approval.totalHpp === totalHpp;
}

export function evaluateConfirmation(s: ConfirmationState, targetMarginBps: BasisPoints = TARGET_MARGIN_BPS): ConfirmationEvaluation {
  const issues: ConfirmationIssue[] = [];
  if (!s.scheduledDate) issues.push({ code: "schedule_missing", message: "Isi tanggal kunjungan yang disepakati." });

  let required: Rupiah | null = null;
  if (!s.agreedTotal) {
    issues.push({ code: "agreed_total_missing", message: "Isi total akhir yang disepakati dengan pelanggan." });
  } else {
    required = requiredDownPayment(s.agreedTotal);
    if (!s.downPaymentAmount || !s.downPaymentVerifiedAt) {
      issues.push({ code: "down_payment_missing", message: `DP belum diverifikasi. Minimal ${formatRupiah(required)} (50% dari total akhir).` });
    } else if (s.downPaymentAmount < required) {
      issues.push({
        code: "down_payment_insufficient",
        message: `DP ${formatRupiah(s.downPaymentAmount)} kurang dari 50% total akhir. Minimal ${formatRupiah(required)}, kurang ${formatRupiah(required - s.downPaymentAmount)}.`,
      });
    }
  }

  let profitability: ProfitabilityResult | null = null;
  let marginApproved = false;
  if (!s.costs) {
    issues.push({ code: "hpp_missing", message: "Lengkapi HPP (upah petugas dan biaya langsung) sebelum konfirmasi." });
  } else if (s.agreedTotal) {
    profitability = evaluateProfitability({ service: s.agreedTotal }, toDirectCostInput(s.costs), targetMarginBps);
    if (!profitability.meetsTarget) {
      marginApproved = approvalCovers(s.approval, s.agreedTotal, profitability.totalHpp);
      if (!marginApproved) {
        issues.push({
          code: "margin_below_target",
          message: `Margin kontribusi ${formatMargin(profitability.contributionMarginBps)} di bawah target ${formatMargin(targetMarginBps)}. Perlu persetujuan owner dengan alasan.`,
        });
      }
    }
  }

  return { ok: issues.length === 0, issues, requiredDownPayment: required, profitability, marginApproved };
}
