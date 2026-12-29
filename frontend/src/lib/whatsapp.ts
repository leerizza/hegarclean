/**
 * WhatsApp click-to-chat (master spec §13). Messages are composed client-side
 * and opened by the customer — nothing is sent automatically, and no access
 * token is involved. The optional WhatsApp Business Cloud API adapter lives in
 * Phase 5 and must read its token from server-side env only.
 */
import { site } from "@/config/site";
import { formatRupiah } from "@/lib/money";
import type { Rupiah } from "@/lib/types";

export function buildWhatsAppUrl(message?: string, phone: string = site.whatsapp): string {
  const base = `https://wa.me/${normalizePhone(phone) ?? site.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/**
 * Normalise an Indonesian phone number to E.164 digits without "+":
 * "0817-7994-4683" / "+62 817 7994 4683" / "817…" → "6281779944683".
 * Returns null when the input cannot be a valid mobile/landline number.
 */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  if (!/^62\d{8,13}$/.test(digits)) return null;
  return digits;
}

/**
 * WhatsApp number for stored requests: an Indonesian mobile number (08…/+628…/628…),
 * normalised the same way on the form and on the server. Landlines are refused
 * because admins reply on WhatsApp.
 */
export function normalizeWhatsAppNumber(input: string): string | null {
  const n = normalizePhone(input);
  return n && /^628\d{7,11}$/.test(n) ? n : null;
}

export const WHATSAPP_REQUIRED_MESSAGE = "Isi nomor WhatsApp supaya admin bisa membalas permintaan Anda";
export const WHATSAPP_INVALID_MESSAGE = "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890";

const signOff = "Terima kasih.";

export const templates = {
  general(): string {
    return `Halo ${site.name}, saya mau tanya soal layanan cuci dan cleaning.`;
  },

  service(serviceName: string, startingPrice?: Rupiah | null, priceSuffix = ""): string {
    const price = startingPrice ? ` (mulai ${formatRupiah(startingPrice)}${priceSuffix})` : "";
    return [
      `Halo ${site.name}, saya mau tanya jadwal dan harga ${serviceName}${price}.`,
      "",
      "Nama:",
      "Alamat/area:",
      "Jumlah/ukuran:",
      "Tanggal dan jam yang diinginkan:",
      "",
      signOff,
    ].join("\n");
  },

  /**
   * Booking details for WhatsApp. `reference` is passed only after the server has
   * confirmed the request is stored; without it the message says so, so the admin
   * knows to record it from the chat.
   */
  booking(b: {
    name?: string;
    address?: string;
    lines: { label: string; quantity: number; unit?: string }[];
    date?: string;
    time?: string;
    estimate?: Rupiah | null;
    reference?: string;
    note?: string;
  }): string {
    const services = b.lines.map((l) => `- ${l.label} × ${l.quantity}${l.unit ? ` ${l.unit}` : ""}`).join("\n");
    return [
      b.reference
        ? `Halo ${site.name}, saya sudah mengirim permintaan pesanan lewat website (nomor ${b.reference}):`
        : `Halo ${site.name}, saya mau memesan:`,
      "",
      `Nama: ${b.name ?? ""}`,
      `Alamat: ${b.address ?? ""}`,
      "Layanan:",
      services || "-",
      `Tanggal yang diinginkan: ${b.date ?? ""}`,
      `Jam yang diinginkan: ${b.time ?? ""}`,
      `Perkiraan biaya: ${b.estimate ? formatRupiah(b.estimate) : "-"}`,
      b.reference ? `Nomor permintaan: ${b.reference}` : "Catatan: permintaan ini belum tercatat di sistem website.",
      ...(b.note ? ["", b.note] : []),
      "",
      `Mohon konfirmasi jadwal dan harga akhirnya. ${signOff}`,
    ].join("\n");
  },

  corporate(c: { company?: string; businessType?: string; services?: string; quantity?: string } = {}): string {
    return [
      `Halo ${site.name}, kami mau minta penawaran untuk usaha kami.`,
      "",
      `Perusahaan: ${c.company ?? ""}`,
      `Jenis usaha: ${c.businessType ?? ""}`,
      `Layanan: ${c.services ?? ""}`,
      `Perkiraan jumlah: ${c.quantity ?? ""}`,
      "",
      signOff,
    ].join("\n");
  },

  /* --- Admin → customer templates (sent manually by staff, one at a time) --- */

  followUp(customerName: string): string {
    return `Halo Kak ${customerName}, kami dari ${site.name}. Soal pertanyaan kemarin, apakah masih ada yang bisa kami bantu?`;
  },

  bookingConfirmation(p: { customerName: string; reference: string; date: string; time: string; total: Rupiah }): string {
    return [
      `Halo Kak ${p.customerName}, pesanan ${p.reference} sudah kami konfirmasi.`,
      `Jadwal: ${p.date} pukul ${p.time}`,
      `Total: ${formatRupiah(p.total)}`,
      "",
      "Tim kami akan menghubungi Kakak sebelum berangkat. Terima kasih.",
    ].join("\n");
  },

  paymentReminder(p: { customerName: string; reference: string; outstanding: Rupiah }): string {
    return `Halo Kak ${p.customerName}, kami mau mengingatkan sisa pembayaran pesanan ${p.reference} sebesar ${formatRupiah(p.outstanding)}. Terima kasih.`;
  },

  reviewRequest(p: { customerName: string; reviewUrl: string }): string {
    // Sent to every customer after every completed job, not only happy ones, and
    // with no discount or gift attached: Google forbids incentivised or selectively requested reviews.
    return [
      `Halo Kak ${p.customerName}, terima kasih sudah memakai jasa ${site.name}.`,
      "Bagaimana hasil pengerjaannya? Kalau ada yang kurang, kabari kami lewat chat ini supaya bisa kami perbaiki.",
      `Kalau berkenan, Kakak juga bisa menulis ulasan di Google, apa adanya: ${p.reviewUrl}`,
    ].join("\n\n");
  },
};

/**
 * Booking reference: HC-YYMMDD-XXXX (Asia/Jakarta date + 4 random chars).
 * Unambiguous alphabet (no 0/O/1/I). The database enforces uniqueness; the
 * server retries on collision.
 */
export function generateBookingReference(now: Date = new Date(), random: () => number = Math.random): string {
  return generateReference("HC", now, random);
}

/** Reference with any 2-letter prefix: HC = booking request, HQ = corporate quotation request. */
export function generateReference(prefix: "HC" | "HQ", now: Date = new Date(), random: () => number = Math.random): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: site.timezone,
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += alphabet[Math.floor(random() * alphabet.length)];
  return `${prefix}-${get("year")}${get("month")}${get("day")}-${code}`;
}
