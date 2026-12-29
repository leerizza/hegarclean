/**
 * Order estimate calculation. Pure and deterministic so the same function can
 * run in the browser (live estimate) and on the server (authoritative
 * validation in the Phase 2 booking API). Prices are ALWAYS looked up from the
 * catalog by id — a client-supplied price is never trusted.
 */
import { minimumOrderRules, type ComboDiscountRule, type SurchargeRule, type TransportPolicy } from "@/config/rules";
import { applyBps, divRoundHalfUp, multiplyPrice } from "@/lib/money";
import type { MinimumOrderCategory, PriceItem, Rupiah, Service } from "@/lib/types";
import { resolveTransport, type TransportResult } from "./transport";

export interface OrderLineInput {
  serviceId: string;
  priceItemId: string;
  /** For items priced by size: how many pieces of this size. */
  quantity: number;
  /** Required for items with `dimensions` (carpets). Meters. */
  dimensions?: Dimensions;
}

export interface Dimensions {
  length: number;
  width: number;
}

export interface SurchargeInput {
  ruleId: string;
  /** Required for ranged surcharges (e.g. heavy cleaning 20–50%). */
  bps?: number;
}

export interface QuoteInput {
  lines: OrderLineInput[];
  /** Discount on the service subtotal, in Rupiah. */
  discount?: Rupiah;
  distanceKm?: number | null;
  surcharges?: SurchargeInput[];
}

export interface QuoteContext {
  services: Service[];
  transportPolicy: TransportPolicy;
  surchargeRules: SurchargeRule[];
  /** When false, items with approval "proposed" are rejected. */
  allowProposedPrices?: boolean;
  minimumOrderAmounts?: Record<MinimumOrderCategory, Rupiah>;
  minimumGeneralCleaningHours?: number;
  /** Automatic discount for several different services in one visit. Applied only when approved. */
  comboDiscount?: ComboDiscountRule;
}

/** How a line priced by size was calculated. */
export interface MeasuredSize extends Dimensions {
  /** Physical area of one piece, exact (length × width). Sides do not change it. */
  areaM2: number;
  sides: 1 | 2;
  /** Tariff per m² of physical area, sides included. */
  ratePerM2: Rupiah;
}

export interface QuoteLine {
  /** Position of this line in the input (invalid lines are skipped). */
  inputIndex: number;
  serviceId: string;
  serviceName: string;
  priceItemId: string;
  label: string;
  unit?: string;
  quantity: number;
  unitPrice: Rupiah;
  lineTotal: Rupiah;
  minimumOrderCategory: MinimumOrderCategory;
  measured?: MeasuredSize;
}

export interface MinimumOrderStatus {
  category: MinimumOrderCategory | null;
  required: Rupiah;
  subtotal: Rupiah;
  shortfall: Rupiah;
  satisfied: boolean;
}

export interface AppliedSurcharge {
  ruleId: string;
  label: string;
  bps: number;
  amount: Rupiah;
}

export interface ComboDiscountResult {
  ruleId: string;
  label: string;
  bps: number;
  /** Subtotal of the services the discount applies to. */
  eligibleSubtotal: Rupiah;
  /** Discount before capping (bps of eligibleSubtotal). */
  fullAmount: Rupiah;
  /** Discount applied. Lower than fullAmount when capped by the minimum order or free transport. */
  amount: Rupiah;
}

export interface ComboStatus {
  /** Different qualifying services in the order. */
  distinctServices: number;
  required: number;
  applied: ComboDiscountResult | null;
}

export interface Quote {
  lines: QuoteLine[];
  serviceSubtotal: Rupiah;
  /** Manual discount + combo discount. */
  discount: Rupiah;
  combo: ComboStatus | null;
  subtotalAfterDiscount: Rupiah;
  minimumOrder: MinimumOrderStatus;
  transport: TransportResult;
  surcharges: AppliedSurcharge[];
  surchargeTotal: Rupiah;
  /** Service after discount + surcharges + known transport fee. */
  estimatedTotal: Rupiah;
  errors: string[];
  valid: boolean;
}

function findPriceItem(ctx: QuoteContext, line: OrderLineInput): { service: Service; item: PriceItem } | string {
  const service = ctx.services.find((s) => s.id === line.serviceId);
  if (!service) return `Layanan tidak dikenal: ${line.serviceId}`;
  const item = service.prices.find((p) => p.id === line.priceItemId);
  if (!item) return `Item harga tidak dikenal: ${line.priceItemId}`;
  if (item.approval === "rejected") return `Harga "${item.label}" tidak berlaku`;
  if (item.approval !== "approved" && !ctx.allowProposedPrices) {
    return `Harga "${item.label}" belum disetujui`;
  }
  if (item.model === "quote") return `"${item.label}" memerlukan penawaran khusus`;
  return { service, item };
}

/** Unit price for a quantity, honouring volume tiers. Returns an error string when below the minimum tier. */
export function resolveUnitPrice(item: PriceItem, quantity: number): Rupiah | string {
  if (item.tiers && item.tiers.length > 0) {
    const sorted = [...item.tiers].sort((a, b) => a.minQty - b.minQty);
    const lowest = sorted[0]!;
    if (quantity < lowest.minQty) {
      return `Minimal ${lowest.minQty} ${item.unit ?? "unit"} untuk harga korporat "${item.label}"`;
    }
    let price = lowest.amount;
    for (const tier of sorted) if (quantity >= tier.minQty) price = tier.amount;
    return price;
  }
  return item.amount;
}

export function validateQuantity(item: PriceItem, quantity: number): string | null {
  if (!Number.isFinite(quantity) || quantity <= 0) return `Jumlah untuk "${item.label}" harus lebih dari 0`;
  const decimals = item.qtyDecimals ?? 0;
  const scaled = quantity * 10 ** decimals;
  if (Math.abs(scaled - Math.round(scaled)) > 1e-9) {
    return decimals === 0
      ? `Jumlah untuk "${item.label}" harus bilangan bulat`
      : `Jumlah untuk "${item.label}" maksimal ${decimals} angka desimal`;
  }
  const minQty = item.minQty ?? (item.tiers ? 0 : 1);
  if (minQty > 0 && quantity < minQty) return `Minimal ${minQty} ${item.unit ?? "unit"} untuk "${item.label}"`;
  if (quantity > 10_000) return `Jumlah untuk "${item.label}" terlalu besar, silakan minta penawaran`;
  return null;
}

/** Size limits in meters. Sizes are entered to the centimeter at most. */
export const DIMENSION_LIMITS = { min: 0.1, max: 50, decimals: 2 } as const;

export function validateDimension(name: string, value: number): string | null {
  const { min, max, decimals } = DIMENSION_LIMITS;
  if (!Number.isFinite(value) || value <= 0) return `${name} harus lebih dari 0 meter`;
  const cm = value * 10 ** decimals;
  if (Math.abs(cm - Math.round(cm)) > 1e-6) return `${name} maksimal ${decimals} angka desimal`;
  if (value < min) return `${name} minimal ${formatDecimal(min)} meter`;
  if (value > max) return `${name} maksimal ${max} meter, silakan minta penawaran`;
  return null;
}

/** 1.5 → "1,5" (Indonesian decimal comma, no trailing zeros). */
export function formatDecimal(value: number): string {
  return String(+value.toFixed(4)).replace(".", ",");
}

/**
 * Price of ONE piece: length × width × amount. `item.amount` already includes
 * the number of sides, so sides are not multiplied here. Computed in whole
 * centimeters, with a single half-up rounding to Rupiah.
 */
export function measurePiece(item: PriceItem, d: Dimensions): { size: MeasuredSize; unitPrice: Rupiah; label: string } | string {
  const error = validateDimension("Panjang", d.length) ?? validateDimension("Lebar", d.width);
  if (error) return error;
  const cm2 = Math.round(d.length * 100) * Math.round(d.width * 100);
  const areaM2 = cm2 / 10_000;
  return {
    size: { length: d.length, width: d.width, areaM2, sides: item.sides ?? 1, ratePerM2: item.amount },
    unitPrice: divRoundHalfUp(item.amount * cm2, 10_000),
    label: `${item.label}, ${formatDecimal(d.length)} × ${formatDecimal(d.width)} m (${formatDecimal(areaM2)} m²)`,
  };
}

export function calculateQuote(input: QuoteInput, ctx: QuoteContext): Quote {
  const errors: string[] = [];
  const lines: QuoteLine[] = [];
  const minAmounts = ctx.minimumOrderAmounts ?? defaultMinimumAmounts();

  if (input.lines.length === 0) errors.push("Pilih minimal satu layanan");

  for (const [inputIndex, raw] of input.lines.entries()) {
    const found = findPriceItem(ctx, raw);
    if (typeof found === "string") {
      errors.push(found);
      continue;
    }
    const { service, item } = found;
    const qtyError = validateQuantity(item, raw.quantity);
    if (qtyError) {
      errors.push(qtyError);
      continue;
    }
    if (item.dimensions) {
      const piece = raw.dimensions ? measurePiece(item, raw.dimensions) : `Isi panjang dan lebar untuk "${item.label}"`;
      if (typeof piece === "string") {
        errors.push(piece);
        continue;
      }
      lines.push({
        inputIndex,
        serviceId: service.id,
        serviceName: service.name,
        priceItemId: item.id,
        label: piece.label,
        // The size is in the label: `quantity` counts pieces, so no area is rounded when stored.
        unit: "lembar",
        quantity: raw.quantity,
        unitPrice: piece.unitPrice,
        lineTotal: piece.unitPrice * raw.quantity,
        minimumOrderCategory: service.minimumOrderCategory,
        measured: piece.size,
      });
      continue;
    }
    const unitPrice = resolveUnitPrice(item, raw.quantity);
    if (typeof unitPrice === "string") {
      errors.push(unitPrice);
      continue;
    }
    const lineTotal = multiplyPrice(unitPrice, raw.quantity, item.qtyDecimals ?? 0);
    lines.push({
      inputIndex,
      serviceId: service.id,
      serviceName: service.name,
      priceItemId: item.id,
      label: item.label,
      unit: item.unit,
      quantity: raw.quantity,
      unitPrice,
      lineTotal,
      minimumOrderCategory: service.minimumOrderCategory,
    });
  }

  // Add-on items (e.g. "Tambahan 1 jam") require their base item in the same visit.
  for (const line of lines) {
    const item = ctx.services.find((s) => s.id === line.serviceId)?.prices.find((p) => p.id === line.priceItemId);
    if (item?.addOnOf && !lines.some((l) => item.addOnOf!.includes(l.priceItemId))) {
      errors.push(`"${item.label}" hanya bisa dipesan bersama paket utamanya`);
    }
  }

  // Minimum general-cleaning duration.
  const minHours = ctx.minimumGeneralCleaningHours ?? 0;
  if (minHours > 0) {
    let hours = 0;
    let hasHourly = false;
    for (const line of lines) {
      const item = ctx.services.find((s) => s.id === line.serviceId)?.prices.find((p) => p.id === line.priceItemId);
      if (item?.hours) {
        hasHourly = true;
        hours += item.hours * line.quantity;
      }
    }
    if (hasHourly && hours < minHours) errors.push(`Durasi general cleaning minimal ${minHours} jam`);
  }

  const serviceSubtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  const manualDiscount = Math.max(0, Math.trunc(input.discount ?? 0));
  if (manualDiscount > serviceSubtotal) errors.push("Diskon melebihi subtotal layanan");

  // Mixed orders use the highest applicable minimum; computed after discounts,
  // excluding transport, surcharges, taxes and tips.
  let category: MinimumOrderCategory | null = null;
  let required = 0;
  for (const line of lines) {
    const amount = minAmounts[line.minimumOrderCategory];
    if (amount > required) {
      required = amount;
      category = line.minimumOrderCategory;
    }
  }

  const combo = resolveCombo(ctx, lines, Math.max(0, serviceSubtotal - manualDiscount), required);
  const discount = manualDiscount + (combo?.applied?.amount ?? 0);
  const subtotalAfterDiscount = Math.max(0, serviceSubtotal - discount);
  const shortfall = Math.max(0, required - subtotalAfterDiscount);
  const minimumOrder: MinimumOrderStatus = {
    category,
    required,
    subtotal: subtotalAfterDiscount,
    shortfall,
    satisfied: shortfall === 0,
  };

  // Surcharges: each condition applied at most once.
  const surcharges: AppliedSurcharge[] = [];
  const seenConditions = new Set<string>();
  for (const s of input.surcharges ?? []) {
    const rule = ctx.surchargeRules.find((r) => r.id === s.ruleId);
    if (!rule) {
      errors.push(`Biaya tambahan tidak dikenal: ${s.ruleId}`);
      continue;
    }
    if (rule.approval === "rejected" || (rule.approval !== "approved" && !ctx.allowProposedPrices)) {
      errors.push(`Biaya tambahan "${rule.label}" belum disetujui`);
      continue;
    }
    if (seenConditions.has(rule.conditionKey)) continue;
    const bps = s.bps ?? rule.minBps;
    if (!Number.isInteger(bps) || bps < rule.minBps || bps > rule.maxBps) {
      errors.push(`Persentase "${rule.label}" harus antara ${rule.minBps / 100}% dan ${rule.maxBps / 100}%`);
      continue;
    }
    seenConditions.add(rule.conditionKey);
    surcharges.push({ ruleId: rule.id, label: rule.label, bps, amount: applyBps(subtotalAfterDiscount, bps) });
  }
  const surchargeTotal = surcharges.reduce((sum, s) => sum + s.amount, 0);

  const transport = resolveTransport(ctx.transportPolicy, subtotalAfterDiscount, input.distanceKm ?? null);

  const estimatedTotal = subtotalAfterDiscount + surchargeTotal + (transport.fee ?? 0);

  if (lines.length > 0 && !minimumOrder.satisfied) {
    errors.push("Minimal pemesanan belum terpenuhi");
  }

  return {
    lines,
    serviceSubtotal,
    discount,
    combo,
    subtotalAfterDiscount,
    minimumOrder,
    transport,
    surcharges,
    surchargeTotal,
    estimatedTotal,
    errors,
    valid: errors.length === 0,
  };
}

/**
 * Combo discount: bps of the eligible services' subtotal once the order has
 * enough different qualifying services. Capped so it never takes the order
 * below its minimum, and never below the free-transport threshold the order
 * had already reached.
 */
function resolveCombo(ctx: QuoteContext, lines: QuoteLine[], subtotal: Rupiah, minimumRequired: Rupiah): ComboStatus | null {
  const rule = ctx.comboDiscount;
  if (!rule || rule.approval === "rejected" || (rule.approval !== "approved" && !ctx.allowProposedPrices)) return null;

  const eligible = lines.filter((l) => rule.eligibleServiceIds.includes(l.serviceId));
  const distinct = new Set(eligible.filter((l) => !rule.nonQualifyingPriceItemIds.includes(l.priceItemId)).map((l) => l.serviceId)).size;
  const status: ComboStatus = { distinctServices: distinct, required: rule.minDistinctServices, applied: null };
  if (distinct < rule.minDistinctServices) return status;

  const eligibleSubtotal = eligible.reduce((sum, l) => sum + l.lineTotal, 0);
  const fullAmount = applyBps(eligibleSubtotal, rule.bps);
  let floor = minimumRequired;
  const freeAbove = ctx.transportPolicy.freeAboveSubtotal;
  if (freeAbove !== undefined && subtotal >= freeAbove) floor = Math.max(floor, freeAbove);
  const amount = Math.max(0, Math.min(fullAmount, subtotal - floor));
  if (amount > 0) {
    status.applied = { ruleId: rule.id, label: rule.label, bps: rule.bps, eligibleSubtotal, fullAmount, amount };
  }
  return status;
}

function defaultMinimumAmounts(): Record<MinimumOrderCategory, Rupiah> {
  return Object.fromEntries(
    Object.values(minimumOrderRules).map((r) => [r.category, r.amount]),
  ) as Record<MinimumOrderCategory, Rupiah>;
}
