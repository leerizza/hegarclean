/**
 * Input validation for public endpoints. Everything a visitor sends is
 * untrusted: prices are never accepted, strings are bounded, and unknown keys
 * are stripped.
 */
import { z } from "zod";
import { site } from "@/config/site";
import { UTM_KEYS } from "@/lib/analytics";
import { normalizeWhatsAppNumber, WHATSAPP_INVALID_MESSAGE, WHATSAPP_REQUIRED_MESSAGE } from "@/lib/whatsapp";
import { BUSINESS_CATEGORIES, FREQUENCIES } from "./validation-options";

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  trimmed(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Required WhatsApp number, normalised exactly like the client forms (normalizeWhatsAppNumber). */
const phone = z
  .string({ message: WHATSAPP_REQUIRED_MESSAGE })
  .trim()
  .max(30, WHATSAPP_INVALID_MESSAGE)
  .transform((v, ctx) => {
    if (!v) {
      ctx.addIssue({ code: "custom", message: WHATSAPP_REQUIRED_MESSAGE });
      return z.NEVER;
    }
    const n = normalizeWhatsAppNumber(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: WHATSAPP_INVALID_MESSAGE });
      return z.NEVER;
    }
    return n;
  });

const attribution = z
  .object(Object.fromEntries(UTM_KEYS.map((k) => [k, trimmed(100).optional()])) as Record<(typeof UTM_KEYS)[number], z.ZodOptional<z.ZodString>>)
  .partial()
  .optional();

/** Today's date (YYYY-MM-DD) in Asia/Jakarta. */
export function jakartaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: site.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const MAX_BOOKING_DAYS_AHEAD = 90;

export function bookingSchema(now: Date = new Date()) {
  const today = jakartaToday(now);
  const latest = addDays(today, MAX_BOOKING_DAYS_AHEAD);
  return z.object({
    lines: z
      .array(
        z.object({
          serviceId: trimmed(60).min(1),
          priceItemId: trimmed(60).min(1),
          quantity: z.number().finite(),
          /** Meters; only for items priced by size. Limits are checked by calculateQuote. */
          dimensions: z
            .object({ length: z.number().finite(), width: z.number().finite() }, { message: "Isi panjang dan lebar dengan angka" })
            .optional(),
        }),
      )
      .min(1, "Pilih minimal satu layanan")
      .max(20, "Maksimal 20 item per kunjungan"),
    /** A stored request always has a WhatsApp number; without one, visitors use the direct WhatsApp consultation instead. */
    customer: z
      .object({
        name: optionalText(120),
        phone,
        area: optionalText(80),
        address: optionalText(300),
      })
      .prefault({ phone: "" }),
    schedule: z
      .object({
        date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid")
          .refine((d) => d >= today, "Tanggal tidak boleh di masa lalu")
          .refine((d) => d <= latest, `Tanggal maksimal ${MAX_BOOKING_DAYS_AHEAD} hari ke depan`)
          .optional()
          .or(z.literal("").transform(() => undefined)),
        time: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tidak valid")
          .optional()
          .or(z.literal("").transform(() => undefined)),
      })
      .prefault({}),
    attribution,
    /** Honeypot: humans never see or fill this field. */
    website: z.string().max(200).optional(),
  });
}
export type BookingRequest = z.infer<ReturnType<typeof bookingSchema>>;

export { BUSINESS_CATEGORIES, FREQUENCIES };

export const quotationSchema = z.object({
  companyName: trimmed(160).min(1, "Nama perusahaan wajib diisi"),
  picName: trimmed(120).min(1, "Nama kontak wajib diisi"),
  phone,
  email: z
    .string()
    .trim()
    .max(160)
    .email("Format email tidak valid")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  businessCategory: z.enum(BUSINESS_CATEGORIES, { message: "Pilih jenis usaha" }),
  propertyLocation: trimmed(200).min(1, "Lokasi properti wajib diisi"),
  requestedServices: z.array(trimmed(80).min(1)).min(1, "Pilih minimal satu layanan").max(20),
  estimatedQuantity: optionalText(200),
  frequency: z.enum(FREQUENCIES).optional().or(z.literal("").transform(() => undefined)),
  preferredSchedule: optionalText(200),
  notes: optionalText(2000),
  attribution,
  website: z.string().max(200).optional(),
});
export type QuotationRequest = z.infer<typeof quotationSchema>;

export function issuesToMessages(error: z.ZodError): string[] {
  return [...new Set(error.issues.map((i) => i.message))];
}
