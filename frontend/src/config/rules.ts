/**
 * Business rules — single source of truth until the admin Business Rules
 * screen (Phase 3) moves these into the database.
 *
 * Every rule carries an approval status. Only `approved` rules are applied to
 * customer-facing estimates; `proposed` rules are kept for owner review and are
 * exercised by the test-suite so they are ready to switch on.
 */
import type { ApprovalStatus, BasisPoints, MinimumOrderCategory, Rupiah } from "@/lib/types";

export interface MinimumOrderRule {
  category: MinimumOrderCategory;
  label: string;
  amount: Rupiah;
}

/** Price list 2026-12-08 §12. Applied per visit and per service location. */
export const minimumOrderRules: Record<MinimumOrderCategory, MinimumOrderRule> = {
  general_kos: { category: "general_kos", label: "General cleaning kos", amount: 135_000 },
  general_rumah: { category: "general_rumah", label: "General cleaning rumah", amount: 135_000 },
  general_apartemen: { category: "general_apartemen", label: "General cleaning apartemen", amount: 135_000 },
  deep_cleaning: { category: "deep_cleaning", label: "Deep cleaning", amount: 225_000 },
  furniture: { category: "furniture", label: "Cuci furnitur", amount: 150_000 },
  specialized: { category: "specialized", label: "Cleaning khusus", amount: 150_000 },
  corporate: { category: "corporate", label: "Corporate cleaning", amount: 500_000 },
  subscription: { category: "subscription", label: "Langganan bulanan", amount: 249_000 },
};

export const minimumOrderPolicy = {
  /**
   * Master spec §6 states these as rules (not proposed seed data), so they are
   * active. Flip to "proposed" to hide minimum-order messaging on the site.
   */
  approval: "approved" as ApprovalStatus,
  minimumGeneralCleaningHours: 2,
};

/* -------------------------------------------------------------------------- */
/* Transportation                                                              */
/* -------------------------------------------------------------------------- */

export interface DistanceZone {
  /** Upper bound in km (inclusive). `null` = no upper bound. */
  maxKm: number | null;
  /** Fee in Rupiah, or `null` when a custom quotation is required. */
  fee: Rupiah | null;
  /** Fee once the order reaches the policy's `zoneFeeThreshold` (e.g. free or reduced). Defaults to `fee`. */
  feeAtThreshold?: Rupiah | null;
  label: string;
}

export interface TransportPolicy {
  id: string;
  approval: ApprovalStatus;
  /** Free transport when the service subtotal (after discount) reaches this amount. */
  freeAboveSubtotal?: Rupiah;
  /** Service subtotal (after discount) from which zones charge `feeAtThreshold` instead of `fee`. */
  zoneFeeThreshold?: Rupiah;
  zones?: DistanceZone[];
  customerNote: string;
}

/** Existing, owner-approved policy shown on the current site. */
export const liveTransportPolicy: TransportPolicy = {
  id: "legacy-free-above-300k",
  approval: "approved",
  freeAboveSubtotal: 300_000,
  customerNote:
    "Gratis biaya transport untuk pesanan mulai Rp300.000. Untuk pesanan di bawah itu, biaya transport dikonfirmasi admin sesuai lokasi.",
};

/**
 * Price list 2026-12-08 §13 — distance from the HegarClean operational base,
 * pending owner approval. Orders from Rp300.000 pay the reduced column.
 */
export const proposedTransportPolicy: TransportPolicy = {
  id: "distance-zones-v2",
  approval: "proposed",
  zoneFeeThreshold: 300_000,
  zones: [
    { maxKm: 5, fee: 15_000, feeAtThreshold: 0, label: "0–5 km" },
    { maxKm: 10, fee: 25_000, feeAtThreshold: 0, label: "di atas 5–10 km" },
    { maxKm: 20, fee: 40_000, feeAtThreshold: 20_000, label: "di atas 10–20 km" },
    { maxKm: null, fee: null, label: "di atas 20 km" },
  ],
  customerNote:
    "Biaya transport dihitung dari jarak basecamp Hegar Clean ke lokasi pengerjaan. Pesanan mulai Rp300.000 gratis biaya transport sampai 10 km.",
};

/* -------------------------------------------------------------------------- */
/* Payment                                                                     */
/* -------------------------------------------------------------------------- */

/** Owner decision 2026-12-09: 50% down payment of the order total to confirm the booking. */
export const paymentPolicy = {
  approval: "approved" as ApprovalStatus,
  downPaymentBps: 5_000 as BasisPoints,
  customerNote:
    "Setelah admin mengonfirmasi jadwal dan total biaya, pesanan dikunci dengan DP 50% dari total pesanan. Sisanya dibayar setelah pekerjaan selesai. Detail pembayaran disampaikan admin lewat WhatsApp.",
};

/* -------------------------------------------------------------------------- */
/* Surcharges                                                                  */
/* -------------------------------------------------------------------------- */

export interface SurchargeRule {
  id: string;
  /** Surcharges sharing a condition key are never applied twice. */
  conditionKey: string;
  label: string;
  minBps: BasisPoints;
  maxBps: BasisPoints;
  approval: ApprovalStatus;
}

/** Price list 2026-12-08 §14 (draft). */
export const surchargeRules: SurchargeRule[] = [
  { id: "heavy", conditionKey: "condition:heavy", label: "Kondisi sangat kotor", minBps: 2_000, maxBps: 5_000, approval: "proposed" },
  { id: "night", conditionKey: "time:night", label: "Layanan malam", minBps: 2_000, maxBps: 2_000, approval: "proposed" },
  { id: "holiday", conditionKey: "date:holiday", label: "Hari libur nasional", minBps: 1_500, maxBps: 1_500, approval: "proposed" },
];

/**
 * Other charges from price list 2026-12-08 §14 (draft). Extra hours are the
 * catalog add-on "tambah-1j" (Rp60.000/jam). Extra worker fee is still to be
 * set by the owner; parking and tolls are passed on at actual cost.
 */
export const extraChargePolicy = {
  approval: "proposed" as ApprovalStatus,
  extraHourPriceItemId: "tambah-1j",
  extraWorkerFee: null as Rupiah | null,
  parkingAndTolls: "actual_cost" as const,
};

/* -------------------------------------------------------------------------- */
/* Promotions                                                                  */
/* -------------------------------------------------------------------------- */

export type PromoEligibility = "new_customer" | "repeat_customer" | "referral" | "seasonal";

export interface PromoRule {
  id: string;
  label: string;
  eligibility: PromoEligibility;
  approval: ApprovalStatus;
  /** Percentage discount on the service subtotal, with an optional cap. */
  bps?: BasisPoints;
  maxAmount?: Rupiah;
  /** Fixed discount. */
  amount?: Rupiah;
  /** Promos never combine with other promos or the combo discount unless set. */
  stackable: boolean;
}

/**
 * Price list 2026-12-08 §15 — all draft, not applied anywhere yet: applying
 * them needs customer history (Phase 3 admin). Bundles carry their own price.
 * No promo may be conditional on a Google review (Google policy; D8).
 */
export const promoRules: PromoRule[] = [
  { id: "new-customer-5", label: "Pelanggan baru", eligibility: "new_customer", approval: "proposed", bps: 500, maxAmount: 25_000, stackable: false },
  { id: "repeat-customer-5", label: "Pelanggan repeat", eligibility: "repeat_customer", approval: "proposed", bps: 500, maxAmount: 30_000, stackable: false },
  { id: "referral-25k", label: "Referral", eligibility: "referral", approval: "proposed", amount: 25_000, stackable: false },
];

/* -------------------------------------------------------------------------- */
/* Profitability                                                               */
/* -------------------------------------------------------------------------- */

export const profitabilityPolicy = {
  targetContributionMarginBps: 4_000 as BasisPoints,
  minimumPriceRoundingStep: 5_000 as Rupiah,
  /**
   * Planning allocation (price list 2026-12-08 §16): target contribution margin
   * at least 40%. These are assumptions for what-if analysis only — NOT
   * compensation agreements or actual costs; validate with actual HPP.
   * Never shown on customer pages.
   */
  planningAllocationBps: {
    company: 4_000,
    employeeCompensation: 4_500,
    transportation: 1_000,
    materials: 500,
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Combo discount                                                              */
/* -------------------------------------------------------------------------- */

export interface ComboDiscountRule {
  id: string;
  approval: ApprovalStatus;
  label: string;
  /** Discount on the subtotal of eligible services, in basis points. */
  bps: BasisPoints;
  /** How many different eligible services the visit needs. */
  minDistinctServices: number;
  eligibleServiceIds: string[];
  /** Small add-ons that are discounted with their service but do not count as a "jenis" on their own. */
  nonQualifyingPriceItemIds: string[];
  customerNote: string;
}

/**
 * Owner decision D4 (2026-12-08): replaces fixed bundles. The discount never
 * pushes the order below the minimum order, and never removes free transport
 * the order already had (see calculateQuote).
 */
export const comboDiscountRule: ComboDiscountRule = {
  id: "combo-2-jenis-10",
  approval: "approved",
  label: "Potongan 10% untuk 2 jenis barang",
  bps: 1_000,
  minDistinctServices: 2,
  eligibleServiceIds: ["cuci-sofa", "cuci-kasur", "cuci-karpet", "cuci-kursi"],
  nonQualifyingPriceItemIds: ["bantal", "guling"],
  customerNote:
    "Kalau dalam satu kunjungan Anda mencuci 2 jenis barang atau lebih (sofa, kasur, karpet, atau kursi), totalnya dipotong 10%. Bantal dan guling ikut dipotong, tetapi tidak dihitung sebagai jenis tersendiri.",
};

/* -------------------------------------------------------------------------- */
/* Scheduling (Phase 3 step 2)                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Operational defaults for assigning field workers. Not customer-facing.
 * `travelBufferMinutes` is added after each job so the same worker is not
 * booked at another address straight away; owner to confirm the value.
 */
export const schedulingPolicy = {
  travelBufferMinutes: 60,
  /** Default job length offered in the assignment form, when none was set. */
  defaultDurationMinutes: 180,
  minDurationMinutes: 30,
  maxDurationMinutes: 720,
  /** Working hours shown in the schedule (Asia/Jakarta). Jobs outside get a warning, not a block. */
  workdayStart: "08:00",
  workdayEnd: "17:00",
  timeZone: "Asia/Jakarta",
} as const;
