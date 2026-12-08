import { formatRupiah } from "@/lib/money";

const TZ = "Asia/Jakarta";

export function fmtDateTime(v: string | Date | null | undefined): string {
  if (!v) return "–";
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(
    new Date(v),
  );
}

/** "2026-12-12" → "Sab, 12 Des 2026" (date only, no timezone shift). */
export function fmtVisitDate(date: string | null, time?: string | null): string {
  if (!date) return "Belum dijadwalkan";
  const d = new Date(`${date}T00:00:00Z`);
  const s = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(d);
  return time ? `${s}, ${time}` : s;
}

export function fmtPhone(e164: string | null): string {
  if (!e164) return "–";
  return `0${e164.slice(2)}`;
}

export const rupiah = (n: number | null | undefined) => (n === null || n === undefined ? "–" : formatRupiah(Number(n)));
