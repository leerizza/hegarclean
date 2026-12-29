/**
 * Bundles, subscriptions and corporate volume pricing — price list 2026-12-08.
 * Subscriptions are owner-approved. Bundles and corporate prices are drafts:
 * not shown publicly until the owner approves them (bundles also need every
 * component price approved).
 */
import type { ApprovalStatus, PriceItem, Rupiah } from "@/lib/types";

export interface PackageComponent {
  serviceId: string;
  priceItemId: string;
  quantity: number;
}

export interface BundlePackage {
  id: string;
  name: string;
  price: Rupiah;
  approval: ApprovalStatus;
  components: PackageComponent[];
  description: string;
}

/**
 * Price list 2026-12-08 §9. Draft until the owner approves them and HPP is
 * validated. Normal price and savings are computed from the live component
 * prices (bundleValue), never stored.
 */
export const bundles: BundlePackage[] = [
  {
    id: "paket-anak-kos",
    name: "Paket Anak Kos",
    price: 339_000,
    approval: "proposed",
    description: "General cleaning kos 2 jam + cuci kasur 100×200 cm.",
    components: [
      { serviceId: "cleaning-kos", priceItemId: "kos-2j", quantity: 1 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-100", quantity: 1 },
    ],
  },
  {
    id: "paket-rumah-nyaman",
    name: "Paket Rumah Nyaman",
    price: 319_000,
    approval: "proposed",
    description: "General cleaning rumah 3 jam + cleaning kamar mandi standar.",
    components: [
      { serviceId: "cleaning-rumah", priceItemId: "rumah-3j", quantity: 1 },
      { serviceId: "cleaning-kamar-mandi", priceItemId: "kamar-mandi-standar", quantity: 1 },
    ],
  },
  {
    id: "paket-keluarga-sehat",
    name: "Paket Keluarga Sehat",
    price: 539_000,
    approval: "proposed",
    description: "Cuci sofa standar 3 dudukan + cuci kasur 160×200 cm.",
    components: [
      { serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 3 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-160", quantity: 1 },
    ],
  },
  {
    id: "paket-furniture-lengkap",
    name: "Paket Furniture Lengkap",
    price: 649_000,
    approval: "proposed",
    description: "Cuci sofa standar 3 dudukan + cuci kasur 160×200 cm + cuci karpet standar maksimal 4 m².",
    components: [
      { serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 3 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-160", quantity: 1 },
      // Built on a draft per-m² rate that the 2027 carpet tariff did not adopt: recompose before offering it.
      { serviceId: "cuci-karpet", priceItemId: "karpet-standar-m2", quantity: 4 },
    ],
  },
  {
    id: "paket-pindahan-studio",
    name: "Paket Pindahan Studio",
    price: 569_000,
    approval: "proposed",
    description: "Deep cleaning apartemen studio + cuci kasur 160×200 cm.",
    components: [
      { serviceId: "cleaning-apartemen", priceItemId: "deep-studio", quantity: 1 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-160", quantity: 1 },
    ],
  },
];

export interface SubscriptionPlan {
  id: string;
  name: string;
  visitsPerMonth: number;
  hoursPerVisit: number;
  price: Rupiah;
  approval: ApprovalStatus;
  /** Single-visit price item this plan replaces, used to show honest savings. */
  baseVisitPriceItem: { serviceId: string; priceItemId: string };
}

export const subscriptionPlans: SubscriptionPlan[] = [
  { id: "kos-basic", name: "Kos Basic", visitsPerMonth: 2, hoursPerVisit: 2, price: 249_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-kos", priceItemId: "kos-2j" } },
  { id: "kos-premium", name: "Kos Premium", visitsPerMonth: 4, hoursPerVisit: 2, price: 499_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-kos", priceItemId: "kos-2j" } },
  { id: "home-basic", name: "Home Basic", visitsPerMonth: 4, hoursPerVisit: 3, price: 699_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-3j" } },
  { id: "home-premium", name: "Home Premium", visitsPerMonth: 4, hoursPerVisit: 4, price: 899_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-4j" } },
  { id: "home-executive", name: "Home Executive", visitsPerMonth: 4, hoursPerVisit: 6, price: 1_299_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-6j" } },
  { id: "home-ultimate", name: "Home Ultimate", visitsPerMonth: 4, hoursPerVisit: 8, price: 1_699_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-8j" } },
];

/** Corporate volume pricing (price list 2026-12-08 §11), draft. Tiers: minimum quantity → "mulai" unit price. Routine contracts use custom quotations. */
export const corporatePriceItems: PriceItem[] = [
  { id: "b2b-kasur-hotel", label: "Cuci kasur hotel", model: "per_unit", unit: "kasur", amount: 195_000, approval: "proposed", tiers: [{ minQty: 10, amount: 195_000 }, { minQty: 30, amount: 175_000 }] },
  { id: "b2b-sofa", label: "Cuci sofa standar", model: "per_unit", unit: "dudukan", amount: 80_000, approval: "proposed", tiers: [{ minQty: 10, amount: 80_000 }] },
  { id: "b2b-kursi-kantor", label: "Cuci kursi kantor", model: "per_unit", unit: "unit", amount: 35_000, approval: "proposed", tiers: [{ minQty: 20, amount: 35_000 }] },
  { id: "b2b-kursi-restoran", label: "Cuci kursi restoran", model: "per_unit", unit: "unit", amount: 35_000, approval: "proposed", tiers: [{ minQty: 20, amount: 35_000 }] },
  { id: "b2b-karpet", label: "Cuci karpet", model: "per_m2", unit: "m²", amount: 30_000, approval: "proposed", qtyDecimals: 1, tiers: [{ minQty: 50, amount: 30_000 }, { minQty: 100, amount: 27_500 }] },
  { id: "b2b-kos-kosong", label: "Cleaning kamar kos kosong", model: "per_unit", unit: "kamar", amount: 185_000, approval: "proposed", tiers: [{ minQty: 5, amount: 185_000 }] },
  { id: "b2b-kantor-4j", label: "Cleaning kantor 4 jam (1 petugas)", model: "fixed", amount: 225_000, approval: "proposed", tiers: [{ minQty: 1, amount: 225_000 }] },
];
