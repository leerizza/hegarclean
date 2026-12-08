/**
 * Bundles, subscriptions and corporate volume pricing — master spec §5.
 * All are `proposed` seed data: none is shown publicly until the owner
 * approves the package AND its component prices.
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

export const bundles: BundlePackage[] = [
  {
    id: "paket-anak-kos",
    name: "Paket Anak Kos",
    price: 229_000,
    approval: "proposed",
    description: "Cleaning kos 2 jam + cuci kasur single.",
    components: [
      { serviceId: "cleaning-kos", priceItemId: "kos-2j", quantity: 1 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-single", quantity: 1 },
    ],
  },
  {
    id: "paket-rumah-nyaman",
    name: "Paket Rumah Nyaman",
    price: 319_000,
    approval: "proposed",
    description: "Cleaning rumah 3 jam + deep cleaning kamar mandi standar.",
    components: [
      { serviceId: "cleaning-rumah", priceItemId: "rumah-3j", quantity: 1 },
      { serviceId: "cleaning-kamar-mandi", priceItemId: "kamar-mandi-standar", quantity: 1 },
    ],
  },
  {
    id: "paket-keluarga-sehat",
    name: "Paket Keluarga Sehat",
    price: 369_000,
    approval: "proposed",
    description: "Cuci sofa 3 dudukan + cuci kasur queen.",
    components: [
      { serviceId: "cuci-sofa", priceItemId: "sofa-kain", quantity: 3 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-queen", quantity: 1 },
    ],
  },
  {
    id: "paket-furniture-lengkap",
    name: "Paket Furniture Lengkap",
    price: 579_000,
    approval: "proposed",
    description: "Cuci sofa 3 dudukan + cuci kasur queen + cuci karpet standar 4 m².",
    components: [
      { serviceId: "cuci-sofa", priceItemId: "sofa-kain", quantity: 3 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-queen", quantity: 1 },
      { serviceId: "cuci-karpet", priceItemId: "karpet-standar-m2", quantity: 4 },
    ],
  },
  {
    id: "paket-pindahan-studio",
    name: "Paket Pindahan Studio",
    price: 449_000,
    approval: "proposed",
    description: "Deep cleaning apartemen studio + cuci kasur queen.",
    components: [
      { serviceId: "cleaning-apartemen", priceItemId: "deep-studio", quantity: 1 },
      { serviceId: "cuci-kasur", priceItemId: "kasur-queen", quantity: 1 },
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
  { id: "kos-premium", name: "Kos Premium", visitsPerMonth: 4, hoursPerVisit: 2, price: 479_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-kos", priceItemId: "kos-2j" } },
  { id: "home-basic", name: "Home Basic", visitsPerMonth: 4, hoursPerVisit: 3, price: 729_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-3j" } },
  { id: "home-premium", name: "Home Premium", visitsPerMonth: 4, hoursPerVisit: 4, price: 899_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-4j" } },
  { id: "home-executive", name: "Home Executive", visitsPerMonth: 4, hoursPerVisit: 6, price: 1_299_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-6j" } },
  { id: "home-ultimate", name: "Home Ultimate", visitsPerMonth: 4, hoursPerVisit: 8, price: 1_699_000, approval: "approved", baseVisitPriceItem: { serviceId: "cleaning-rumah", priceItemId: "rumah-8j" } },
];

/** Corporate volume pricing (master spec §5). Tiers: minimum quantity → unit price. */
export const corporatePriceItems: PriceItem[] = [
  { id: "b2b-kasur-hotel", label: "Kasur hotel", model: "per_unit", unit: "kasur", amount: 100_000, approval: "proposed", tiers: [{ minQty: 10, amount: 100_000 }, { minQty: 30, amount: 85_000 }] },
  { id: "b2b-kursi-kantor", label: "Kursi kantor", model: "per_unit", unit: "unit", amount: 30_000, approval: "proposed", tiers: [{ minQty: 20, amount: 30_000 }] },
  { id: "b2b-kursi-restoran", label: "Kursi restoran", model: "per_unit", unit: "unit", amount: 30_000, approval: "proposed", tiers: [{ minQty: 20, amount: 30_000 }] },
  { id: "b2b-sofa", label: "Sofa", model: "per_unit", unit: "dudukan", amount: 55_000, approval: "proposed", tiers: [{ minQty: 10, amount: 55_000 }] },
  { id: "b2b-karpet", label: "Karpet", model: "per_m2", unit: "m²", amount: 40_000, approval: "proposed", qtyDecimals: 1, tiers: [{ minQty: 50, amount: 40_000 }, { minQty: 100, amount: 35_000 }] },
  { id: "b2b-kos-kosong", label: "Cleaning kamar kos kosong", model: "per_unit", unit: "kamar", amount: 150_000, approval: "proposed", tiers: [{ minQty: 5, amount: 150_000 }] },
  { id: "b2b-kantor-4j", label: "Cleaning kantor 4 jam", model: "fixed", amount: 225_000, approval: "proposed", tiers: [{ minQty: 1, amount: 225_000 }] },
];
