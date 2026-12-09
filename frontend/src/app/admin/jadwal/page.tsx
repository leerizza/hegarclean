import Link from "next/link";
import { BookingStatusBadge } from "@/components/admin/StatusBadge";
import { fmtVisitDate } from "@/components/admin/format";
import { getWeekSchedule } from "@/server/admin/assignments";
import { addDays, endTime, fmtDuration, outsideWorkday, todayJakarta, weekDays, weekStart } from "@/server/admin/scheduling";
import { listEmployees, listTimeOff } from "@/server/admin/team";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jadwal" };

type Search = Promise<{ minggu?: string; petugas?: string }>;

const UUID = /^[0-9a-f-]{36}$/i;
const LOCKED = new Set(["confirmed", "assigned", "in_progress", "completed"]);

export default async function SchedulePage({ searchParams }: { searchParams: Search }) {
  await requireStaff();
  const sp = await searchParams;
  const start = weekStart(sp.minggu);
  const days = weekDays(start);
  const employeeId = sp.petugas && UUID.test(sp.petugas) ? sp.petugas : undefined;
  const db = getDb()!;
  const [entries, employees, timeOff] = await Promise.all([
    getWeekSchedule(db, start, employeeId),
    listEmployees(db, { activeOnly: true }),
    listTimeOff(db, { from: start, to: days[6]! }),
  ]);
  const today = todayJakarta();
  const q = (minggu: string) => `/admin/jadwal?minggu=${minggu}${employeeId ? `&petugas=${employeeId}` : ""}`;
  const unassigned = entries.filter((e) => e.team.length === 0 && (e.status === "confirmed" || e.status === "in_progress")).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Jadwal</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {fmtVisitDate(start)} – {fmtVisitDate(days[6]!)} · {entries.length} kunjungan
            {unassigned > 0 && <strong className="text-amber-800"> · {unassigned} belum ada tim</strong>}
          </p>
        </div>
        <nav aria-label="Pindah minggu" className="flex flex-wrap items-center gap-2 text-sm">
          <Link href={q(addDays(start, -7))} className="btn-outline min-h-9 px-3">
            ← Minggu lalu
          </Link>
          <Link href={q(weekStart(today))} className="btn-outline min-h-9 px-3">
            Minggu ini
          </Link>
          <Link href={q(addDays(start, 7))} className="btn-outline min-h-9 px-3">
            Minggu depan →
          </Link>
        </nav>
      </div>

      <form className="mt-4 flex flex-wrap items-end gap-2" action="/admin/jadwal">
        <input type="hidden" name="minggu" value={start} />
        <label className="text-sm font-medium">
          Petugas
          <select name="petugas" defaultValue={employeeId ?? ""} className="input mt-1 py-1.5 text-sm">
            <option value="">Semua</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-outline min-h-10 px-4">
          Tampilkan
        </button>
      </form>

      <ol className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-7">
        {days.map((d) => {
          const dayEntries = entries.filter((e) => e.scheduled_date === d);
          const off = timeOff.filter((t) => t.start_date <= d && t.end_date >= d && (!employeeId || t.employee_id === employeeId));
          return (
            <li key={d} className={`rounded-2xl border bg-white p-3 ${d === today ? "border-brand ring-1 ring-brand" : "border-slate-200"}`}>
              <h2 className="text-sm font-bold">
                {fmtVisitDate(d)}
                {d === today && <span className="ml-1 text-xs font-medium text-brand">· hari ini</span>}
              </h2>
              {off.length > 0 && <p className="mt-1 text-xs text-ink-muted">Cuti/libur: {off.map((t) => t.employee_name).join(", ")}</p>}
              {dayEntries.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">Kosong</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {dayEntries.map((e) => {
                    const duration = e.duration_minutes;
                    const late = e.scheduled_time && duration ? outsideWorkday(e.scheduled_time, duration) : false;
                    return (
                      <li key={e.reference} className={`rounded-xl border p-2 text-xs ${LOCKED.has(e.status) ? "border-slate-200" : "border-dashed border-slate-300 bg-slate-50"}`}>
                        <p className="font-semibold">
                          {e.scheduled_time ?? "Jam belum diisi"}
                          {e.scheduled_time && duration ? `–${endTime(e.scheduled_time, duration)}` : ""}
                        </p>
                        <Link href={`/admin/bookings/${e.reference}`} className="font-medium text-brand hover:underline">
                          {e.reference}
                        </Link>
                        <p className="mt-0.5">
                          {e.customer_name || "–"} · {e.area || "–"}
                        </p>
                        {e.items_summary && <p className="mt-0.5 text-ink-muted">{e.items_summary}</p>}
                        <div className="mt-1">
                          <BookingStatusBadge status={e.status} />
                        </div>
                        <p className={`mt-1 ${e.team.length ? "" : "font-medium text-amber-800"}`}>
                          {e.team.length ? `Tim: ${e.team.map((t) => (t.is_lead ? `${t.name} (ketua)` : t.name)).join(", ")}` : LOCKED.has(e.status) ? "Belum ada tim" : "Belum dikonfirmasi"}
                        </p>
                        {duration && <p className="text-ink-muted">Perkiraan {fmtDuration(duration)}</p>}
                        {late && <p className="text-amber-800">Di luar jam kerja</p>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs text-ink-muted">Kotak bergaris putus-putus: booking yang belum dikonfirmasi (DP belum masuk), jadwalnya belum terkunci.</p>
    </>
  );
}
