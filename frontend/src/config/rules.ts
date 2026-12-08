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

/** Master spec §6. Applied per visit and per service location. */
export const minimumOrderRules: Record<MinimumOrderCategory, MinimumOrderRule> = {
  general_kos: { category: "general_kos", label: "General cleaning kos", amount: 135_000 },
  general_rumah: { category: "general_rumah", label: "General cleaning rumah", amount: 150_000 },
  general_apartemen: { category: "general_apartemen", label: "General cleaning apartemen", amount: 150_000 },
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
  label: string;
}

export interface TransportPolicy {
  id: string;
  approval: ApprovalStatus;
  /** Free transport when the service subtotal (after discount) reaches this amount. */
  freeAboveSubtotal?: Rupiah;
  zones?: DistanceZone[];
  customerNote: string;
}

/** Existing, owner-approved policy shown on the current site. */
export const liveTransportPolicy: TransportPolicy = {
  id: "legacy-free-above-300k",
  approval: "approved",
  freeAboveSubtotal: 300_000,
  customerNote:
    "Gratis ongkos transport untuk order mulai Rp300.000. Di bawah itu, biaya transport dikonfirmasi admin sesuai lokasi Anda.",
};

/** Master spec §7 — distance-based zones, pending owner approval. */
export const proposedTransportPolicy: TransportPolicy = {
  id: "distance-zones-v1",
  approval: "proposed",
  zones: [
    { maxKm: 5, fee: 0, label: "0–5 km" },
    { maxKm: 10, fee: 20_000, label: "di atas 5–10 km" },
    { maxKm: 20, fee: 35_000, label: "di atas 10–20 km" },
    { maxKm: null, fee: null, label: "di atas 20 km" },
  ],
  customerNote: "Biaya transport dihitung dari jarak tempuh ke lokasi Anda.",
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

export const surchargeRules: SurchargeRule[] = [
  { id: "heavy", conditionKey: "condition:heavy", label: "Kondisi sangat kotor", minBps: 2_000, maxBps: 5_000, approval: "proposed" },
  { id: "night", conditionKey: "time:night", label: "Layanan malam", minBps: 2_000, maxBps: 2_000, approval: "proposed" },
  { id: "holiday", conditionKey: "date:holiday", label: "Hari libur nasional", minBps: 1_500, maxBps: 1_500, approval: "proposed" },
];

/* -------------------------------------------------------------------------- */
/* Profitability                                                               */
/* -------------------------------------------------------------------------- */

export const profitabilityPolicy = {
  targetContributionMarginBps: 4_000 as BasisPoints,
  minimumPriceRoundingStep: 5_000 as Rupiah,
  /**
   * Planning allocation from master spec §9. These are assumptions for
   * what-if analysis only — NOT compensation agreements or actual costs.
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
  label: "Hemat combo 10%",
  bps: 1_000,
  minDistinctServices: 2,
  eligibleServiceIds: ["cuci-sofa", "cuci-kasur", "cuci-karpet", "cuci-kursi"],
  nonQualifyingPriceItemIds: ["bantal", "guling"],
  customerNote:
    "Cuci 2 jenis barang atau lebih dalam satu kunjungan (sofa, kasur, karpet, kursi), hemat 10%. Bantal dan guling ikut didiskon, tetapi tidak dihitung sebagai jenis tersendiri.",
};
