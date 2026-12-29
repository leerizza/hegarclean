/**
 * Read-side helpers over the catalog. Every public surface (pages, sitemap,
 * schema, calculator) goes through these so visibility rules live in one place.
 */
import { env } from "@/config/env";
import { categories, services } from "@/data/catalog";
import { bundles, subscriptionPlans, type BundlePackage, type SubscriptionPlan } from "@/data/packages";
import type { PriceItem, Rupiah, Service, ServiceCategoryId } from "@/lib/types";

export interface VisibilityOptions {
  /** Include drafts and proposed prices (owner preview only). */
  preview?: boolean;
}

const previewDefault = () => env.previewDrafts;

export function isPriceVisible(item: PriceItem, opts: VisibilityOptions = {}): boolean {
  if (item.approval === "rejected") return false;
  return item.approval === "approved" || (opts.preview ?? previewDefault());
}

export function isServicePublic(service: Service): boolean {
  return service.status === "published" && service.operational && service.prices.some((p) => p.approval === "approved");
}

export function isServiceVisible(service: Service, opts: VisibilityOptions = {}): boolean {
  return isServicePublic(service) || (opts.preview ?? previewDefault());
}

export function visibleServices(opts: VisibilityOptions = {}): Service[] {
  return services.filter((s) => isServiceVisible(s, opts));
}

export function publicServices(): Service[] {
  return services.filter(isServicePublic);
}

export function getServiceByPath(path: string, opts: VisibilityOptions = {}): Service | undefined {
  const s = services.find((x) => x.path === path);
  return s && isServiceVisible(s, opts) ? s : undefined;
}

export function getServiceById(id: string): Service | undefined {
  return services.find((s) => s.id === id);
}

export function visiblePrices(service: Service, opts: VisibilityOptions = {}): PriceItem[] {
  return service.prices.filter((p) => isPriceVisible(p, opts));
}

/** Lowest visible unit price, used for "mulai Rp…" labels and schema Offer.price. */
export function startingPrice(service: Service, opts: VisibilityOptions = {}): Rupiah | null {
  const prices = visiblePrices(service, opts).filter((p) => !p.addOnOf && !p.accessory && p.model !== "quote");
  if (prices.length === 0) return null;
  return Math.min(...prices.map((p) => p.amount));
}

/** The item behind `startingPrice`. */
function startingItem(service: Service, opts: VisibilityOptions = {}): PriceItem | undefined {
  const price = startingPrice(service, opts);
  return visiblePrices(service, opts).find((p) => p.amount === price && !p.addOnOf && !p.accessory);
}

/** What the starting price is per: "/dudukan", or "/m² per sisi" for a one-sided carpet wash. */
export function startingPriceSuffix(service: Service, opts: VisibilityOptions = {}): string {
  const item = startingItem(service, opts);
  return item ? unitSuffix(item) + (item.sides === 1 ? " per sisi" : "") : "";
}

export function categoryName(id: ServiceCategoryId): string {
  return categories.find((c) => c.id === id)?.name ?? id;
}

export function relatedServices(service: Service, opts: VisibilityOptions = {}): Service[] {
  return service.related
    .map((id) => getServiceById(id))
    .filter((s): s is Service => !!s && isServiceVisible(s, opts));
}

export function unitSuffix(item: PriceItem): string {
  switch (item.model) {
    case "per_unit":
    case "per_m2":
    case "per_meter":
    case "per_kg":
    case "per_hour":
      return item.unit ? `/${item.unit}` : "";
    default:
      return "";
  }
}

/* -------------------------------------------------------------------------- */
/* Packages                                                                    */
/* -------------------------------------------------------------------------- */

export interface BundleValue {
  /** Sum of the APPROVED individual prices; null if any component price is not approved. */
  individualTotal: Rupiah | null;
  /** Honest saving vs. individual prices; null when it cannot be verified or is not positive. */
  savings: Rupiah | null;
}

function findItem(serviceId: string, priceItemId: string): PriceItem | undefined {
  return getServiceById(serviceId)?.prices.find((p) => p.id === priceItemId);
}

/**
 * Package savings are computed from approved individual prices only (master
 * spec §5: "Do not display fake discounts"). If any component is not an
 * approved price, no saving is claimed.
 */
export function bundleValue(bundle: BundlePackage): BundleValue {
  let total = 0;
  for (const c of bundle.components) {
    const item = findItem(c.serviceId, c.priceItemId);
    if (!item || item.approval !== "approved") return { individualTotal: null, savings: null };
    total += item.amount * c.quantity;
  }
  const savings = total - bundle.price;
  return { individualTotal: total, savings: savings > 0 ? savings : null };
}

export function subscriptionValue(plan: SubscriptionPlan): BundleValue {
  const item = findItem(plan.baseVisitPriceItem.serviceId, plan.baseVisitPriceItem.priceItemId);
  if (!item || item.approval !== "approved") return { individualTotal: null, savings: null };
  const total = item.amount * plan.visitsPerMonth;
  const savings = total - plan.price;
  return { individualTotal: total, savings: savings > 0 ? savings : null };
}

/** True when a bundle is built on a price the owner rejected — it must be recomposed before it can be offered. */
export function bundleUsesRejectedPrice(bundle: BundlePackage): boolean {
  return bundle.components.some((c) => findItem(c.serviceId, c.priceItemId)?.approval === "rejected");
}

export function visibleBundles(opts: VisibilityOptions = {}): BundlePackage[] {
  return bundles.filter(
    (b) => b.approval !== "rejected" && !bundleUsesRejectedPrice(b) && (b.approval === "approved" || (opts.preview ?? previewDefault())),
  );
}

export function visibleSubscriptions(opts: VisibilityOptions = {}): SubscriptionPlan[] {
  return subscriptionPlans.filter((p) => p.approval !== "rejected" && (p.approval === "approved" || (opts.preview ?? previewDefault())));
}
