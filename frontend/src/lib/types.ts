/**
 * Domain types for the HegarClean catalog and pricing engine.
 *
 * Money is always an integer number of Rupiah (IDR has no minor unit in practice).
 * Percentages are integer basis points (1% = 100 bps) so no floating-point math
 * touches financial values.
 */

export type Rupiah = number;
export type BasisPoints = number;

/** Whether a record may appear on the public website. */
export type PublishStatus = "published" | "draft";

/**
 * approved  – price/rule confirmed by the owner and safe to show customers.
 * proposed  – seed value from the master spec awaiting owner review. Never shown publicly.
 * rejected  – reviewed and declined by the owner. Kept as a record; never shown, not even in preview.
 */
export type ApprovalStatus = "approved" | "proposed" | "rejected";

export type PricingModel =
  | "fixed" // flat price per job/item
  | "per_unit" // price × quantity (dudukan, unit, jok, ...)
  | "per_m2" // price × area in m²
  | "per_meter" // price × length in meters (retired karpet pricing, kept for the record)
  | "per_kg"
  | "per_hour"
  | "starting_at" // indicative, final price after survey
  | "quote"; // custom quotation only

export type MinimumOrderCategory =
  | "general_kos"
  | "general_rumah"
  | "general_apartemen"
  | "deep_cleaning"
  | "furniture"
  | "specialized"
  | "corporate"
  | "subscription";

export type ServiceCategoryId =
  | "residential"
  | "furniture"
  | "specialized"
  | "commercial"
  | "recurring"
  | "vehicle";

export interface PriceTier {
  /** Minimum quantity for this tier (inclusive). */
  minQty: number;
  amount: Rupiah;
}

export interface PriceItem {
  id: string;
  label: string;
  model: PricingModel;
  amount: Rupiah;
  /** Display unit, e.g. "dudukan", "m²", "jok". */
  unit?: string;
  approval: ApprovalStatus;
  /** Smallest quantity that may be ordered for this item. Defaults to 1. */
  minQty?: number;
  /** Max decimal places allowed for quantity (area/weight). Defaults to 0. */
  qtyDecimals?: number;
  /**
   * Priced by measured size: the order gives length × width of one piece, and
   * `quantity` counts pieces of that size. `amount` is per m² of physical area.
   */
  dimensions?: boolean;
  /** Sides washed. Already included in `amount`: never multiply by it again. */
  sides?: 1 | 2;
  /** Volume tiers (B2B). When present, `amount` is the lowest-tier price. */
  tiers?: PriceTier[];
  /** This item may only be ordered together with one of these price item ids. */
  addOnOf?: string[];
  /**
   * Not one of the service's main items: an extra ordered alongside them
   * (pillows, a headboard) or a lighter alternative (vacuum without washing).
   * It can be ordered on its own, but it is not used for the service's "mulai"
   * (starting) price, which would otherwise mislead (e.g. "cuci kasur mulai Rp19.000").
   */
  accessory?: boolean;
  /** Included duration in hours (general cleaning). */
  hours?: number;
  /** Number of workers included. */
  workers?: number;
  note?: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SeoMeta {
  title: string;
  description: string;
  /** Primary target query, used for internal planning only (never as meta keywords). */
  primaryQuery?: string;
}

export interface Service {
  id: string;
  /** Public URL path, e.g. "/cuci-sofa". */
  path: string;
  name: string;
  category: ServiceCategoryId;
  status: PublishStatus;
  /** Owner has confirmed the team can deliver this service today. */
  operational: boolean;
  minimumOrderCategory: MinimumOrderCategory;
  summary: string;
  description: string[];
  image?: { src: string; alt: string };
  prices: PriceItem[];
  estimatedDuration?: string;
  workers?: number;
  inclusions: string[];
  exclusions: string[];
  /** Related service ids for upsell/internal linking. */
  related: string[];
  faqs: FaqItem[];
  seo: SeoMeta;
}

export interface ServiceCategory {
  id: ServiceCategoryId;
  name: string;
  description: string;
}
