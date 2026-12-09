/**
 * Pure scheduling helpers (no database): week ranges, durations, working-hour
 * checks and the job message sent to the field team. Shared by pages and tests.
 */
import { schedulingPolicy } from "@/config/rules";
import type { ServiceCategoryId } from "@/lib/types";

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Skill choices for field workers: the catalog's service categories. */
export const SKILLS: { id: ServiceCategoryId; label: string }[] = [
  { id: "furniture", label: "Cuci furnitur" },
  { id: "vehicle", label: "Interior kendaraan" },
  { id: "residential", label: "Cleaning rumah/kos/apartemen" },
  { id: "specialized", label: "Cleaning khusus" },
  { id: "commercial", label: "Komersial" },
  { id: "recurring", label: "Berkala" },
];

export const skillLabel = (id: string) => SKILLS.find((s) => s.id === id)?.label ?? id;
export const isSkill = (v: string): v is ServiceCategoryId => SKILLS.some((s) => s.id === v);

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(iso: string, days: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

/** Today's calendar date in Asia/Jakarta (YYYY-MM-DD). */
export function todayJakarta(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: schedulingPolicy.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Monday of the week containing `iso` (weeks run Monday–Sunday). Invalid input → this week. */
export function weekStart(iso: string | undefined, now: Date = new Date()): string {
  const base = iso && DATE_RE.test(iso) && !Number.isNaN(toDate(iso).getTime()) ? iso : todayJakarta(now);
  const dow = toDate(base).getUTCDay(); // 0 = Sunday
  return addDays(base, dow === 0 ? -6 : 1 - dow);
}

export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** "3" / "2,5" / "1.5" hours → minutes, rounded to 15. Out of range or invalid → null. */
export function parseDurationHours(input: string): number | null {
  const v = Number(input.trim().replace(",", "."));
  if (!Number.isFinite(v) || v <= 0) return null;
  const minutes = Math.round((v * 60) / 15) * 15;
  if (minutes < schedulingPolicy.minDurationMinutes || minutes > schedulingPolicy.maxDurationMinutes) return null;
  return minutes;
}

export function fmtDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} jam ${m} menit` : `${h} jam`;
}

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

export function endTime(start: string, durationMinutes: number): string {
  const t = toMinutes(start) + durationMinutes;
  const h = Math.floor(t / 60);
  const m = t % 60;
  return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}${h >= 24 ? " (+1 hari)" : ""}`;
}

/** True when the job starts before or ends after working hours (a warning only, never a block). */
export function outsideWorkday(start: string, durationMinutes: number): boolean {
  const s = toMinutes(start);
  return s < toMinutes(schedulingPolicy.workdayStart) || s + durationMinutes > toMinutes(schedulingPolicy.workdayEnd);
}

export interface JobMessageInput {
  reference: string;
  dateLabel: string;
  start: string;
  durationMinutes: number;
  customerName: string | null;
  customerPhone: string | null;
  area: string | null;
  address: string | null;
  items: string[];
  team: { name: string; isLead: boolean }[];
}

/** Job brief for a field worker, opened by the admin in WhatsApp (nothing is sent automatically). */
export function jobMessage(j: JobMessageInput): string {
  const phone = j.customerPhone ? `0${j.customerPhone.slice(2)}` : "-";
  const team = j.team.map((t) => (t.isLead ? `${t.name} (ketua)` : t.name)).join(", ");
  return [
    `Tugas Hegar Clean ${j.reference}`,
    "",
    `Tanggal: ${j.dateLabel}`,
    `Jam: ${j.start}–${endTime(j.start, j.durationMinutes)} (perkiraan ${fmtDuration(j.durationMinutes)})`,
    `Pelanggan: ${j.customerName || "-"} (${phone})`,
    `Area: ${j.area || "-"}`,
    `Alamat: ${j.address || "-"}`,
    "",
    "Pekerjaan:",
    ...j.items.map((i) => `- ${i}`),
    "",
    `Tim: ${team || "-"}`,
    "",
    "Kabari admin kalau ada kendala di lokasi.",
  ].join("\n");
}
