/**
 * Order estimate calculation. Pure and deterministic so the same function can
 * run in the browser (live estimate) and on the server (authoritative
 * validation in the Phase 2 booking API). Prices are ALWAYS looked up from the
 * catalog by id — a client-supplied price is never trusted.
 */
import { minimumOrderRules, type SurchargeRule, type TransportPolicy } from "@/config/rules";
import { applyBps, multiplyPrice } from "@/lib/money";
import type { MinimumOrderCategory, PriceItem, Rupiah, Service } from "@/lib/types";
import { resolveTransport, type TransportResult } from "./transport";

export interface OrderLineInput {
  serviceId: string;
  priceItemId: string;
  quantity: number;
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
}

export interface QuoteLine {
  serviceId: string;
  serviceName: string;
  priceItemId: string;
  label: string;
  unit?: string;
  quantity: number;
  unitPrice: Rupiah;
  lineTotal: Rupiah;
  minimumOrderCategory: MinimumOrderCategory;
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

export interface Quote {
  lines: QuoteLine[];
  serviceSubtotal: Rupiah;
  discount: Rupiah;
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

export function calculateQuote(input: QuoteInput, ctx: QuoteContext): Quote {
  const errors: string[] = [];
  const lines: QuoteLine[] = [];
  const minAmounts = ctx.minimumOrderAmounts ?? defaultMinimumAmounts();

  if (input.lines.length === 0) errors.push("Pilih minimal satu layanan");

  for (const raw of input.lines) {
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
    const unitPrice = resolveUnitPrice(item, raw.quantity);
    if (typeof unitPrice === "string") {
      errors.push(unitPrice);
      continue;
    }
    const lineTotal = multiplyPrice(unitPrice, raw.quantity, item.qtyDecimals ?? 0);
    lines.push({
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

  const discount = Math.max(0, Math.trunc(input.discount ?? 0));
  if (discount > serviceSubtotal) errors.push("Diskon melebihi subtotal layanan");
  const subtotalAfterDiscount = Math.max(0, serviceSubtotal - discount);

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
    errors.push("Minimum pemesanan belum terpenuhi");
  }

  return {
    lines,
    serviceSubtotal,
    discount,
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

function defaultMinimumAmounts(): Record<MinimumOrderCategory, Rupiah> {
  return Object.fromEntries(
    Object.values(minimumOrderRules).map((r) => [r.category, r.amount]),
  ) as Record<MinimumOrderCategory, Rupiah>;
}
