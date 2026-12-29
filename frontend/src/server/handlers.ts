/**
 * Request handling for public submissions, independent of Next.js so it can
 * be tested against PGlite. Route files only parse the HTTP request.
 */
import { env } from "@/config/env";
import { comboDiscountRule, liveTransportPolicy, minimumOrderPolicy, minimumOrderRules } from "@/config/rules";
import { visibleServices } from "@/lib/catalog";
import { calculateQuote } from "@/lib/pricing/quote";
import { generateReference } from "@/lib/whatsapp";
import type { Db } from "./db-types";
import { createBooking, createQuotationLead, recentSubmissionCount } from "./repositories";
import { bookingSchema, issuesToMessages, quotationSchema } from "./validation";

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

export interface HandlerContext {
  db: Db | null;
  ipHash: string | null;
  now?: Date;
  random?: () => number;
  logError?: (err: unknown) => void;
}

export const RATE_LIMITS = {
  bookings: { max: 5, windowMinutes: 10 },
  leads: { max: 3, windowMinutes: 10 },
} as const;

const UNAVAILABLE: HandlerResult = {
  status: 503,
  body: { error: "Penyimpanan sedang tidak tersedia. Silakan lanjutkan lewat WhatsApp." },
};

export async function handleCreateBooking(payload: unknown, ctx: HandlerContext): Promise<HandlerResult> {
  const now = ctx.now ?? new Date();
  const parsed = bookingSchema(now).safeParse(payload);
  if (!parsed.success) return { status: 422, body: { errors: issuesToMessages(parsed.error) } };
  const req = parsed.data;

  // Honeypot filled → pretend success, store nothing.
  if (req.website) return { status: 201, body: { reference: generateReference("HC", now, ctx.random) } };

  // Authoritative price calculation. Client-sent prices do not exist in the schema.
  const services = visibleServices();
  const quote = calculateQuote(
    { lines: req.lines },
    {
      services,
      transportPolicy: liveTransportPolicy,
      surchargeRules: [],
      allowProposedPrices: env.previewDrafts,
      minimumGeneralCleaningHours: minimumOrderPolicy.minimumGeneralCleaningHours,
      comboDiscount: comboDiscountRule,
    },
  );
  if (!quote.valid) return { status: 422, body: { errors: quote.errors } };

  if (!ctx.db) return UNAVAILABLE;
  try {
    if (ctx.ipHash) {
      const n = await recentSubmissionCount(ctx.db, "bookings", ctx.ipHash, RATE_LIMITS.bookings.windowMinutes);
      if (n >= RATE_LIMITS.bookings.max) {
        return { status: 429, body: { error: "Terlalu banyak permintaan. Silakan lanjutkan lewat WhatsApp." } };
      }
    }
    const pricingSnapshot = {
      calculatedAt: now.toISOString(),
      transportPolicyId: liveTransportPolicy.id,
      minimumOrder: quote.minimumOrder.category ? minimumOrderRules[quote.minimumOrder.category] : null,
      lines: quote.lines.map((l) => ({ priceItemId: l.priceItemId, unitPrice: l.unitPrice, ...(l.measured ? { measured: l.measured } : {}) })),
      comboDiscount: quote.combo?.applied ?? null,
      previewPrices: env.previewDrafts,
    };
    const saved = await createBooking(ctx.db, { request: req, quote, pricingSnapshot, ipHash: ctx.ipHash }, { now, random: ctx.random });
    return {
      status: 201,
      body: {
        reference: saved.reference,
        estimatedTotal: quote.estimatedTotal,
        serviceSubtotal: quote.serviceSubtotal,
        discount: quote.discount,
        transport: { status: quote.transport.status, reason: quote.transport.reason },
        lines: quote.lines.map((l) => ({
          serviceName: l.serviceName,
          label: l.label,
          unit: l.unit ?? null,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        })),
      },
    };
  } catch (err) {
    ctx.logError?.(err);
    return UNAVAILABLE;
  }
}

export async function handleCreateQuotation(payload: unknown, ctx: HandlerContext): Promise<HandlerResult> {
  const now = ctx.now ?? new Date();
  const parsed = quotationSchema.safeParse(payload);
  if (!parsed.success) return { status: 422, body: { errors: issuesToMessages(parsed.error) } };
  const req = parsed.data;
  if (req.website) return { status: 201, body: { reference: generateReference("HQ", now, ctx.random) } };

  if (!ctx.db) return UNAVAILABLE;
  try {
    if (ctx.ipHash) {
      const n = await recentSubmissionCount(ctx.db, "leads", ctx.ipHash, RATE_LIMITS.leads.windowMinutes);
      if (n >= RATE_LIMITS.leads.max) {
        return { status: 429, body: { error: "Terlalu banyak permintaan. Silakan lanjutkan lewat WhatsApp." } };
      }
    }
    const saved = await createQuotationLead(ctx.db, { request: req, ipHash: ctx.ipHash }, { now, random: ctx.random });
    return { status: 201, body: { reference: saved.reference } };
  } catch (err) {
    ctx.logError?.(err);
    return UNAVAILABLE;
  }
}
