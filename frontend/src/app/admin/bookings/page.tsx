import Link from "next/link";
import { BookingStatusBadge } from "@/components/admin/StatusBadge";
import { Pagination } from "@/components/admin/Pagination";
import { fmtDateTime, fmtPhone, fmtVisitDate, rupiah } from "@/components/admin/format";
import { bookingStatusCounts, listBookings } from "@/server/admin/bookings";
import { bookingStatusLabels, bookingStatuses, isBookingStatus } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { createTimer } from "@/server/timing";

export const dynamic = "force-dynamic";
export const metadata = { title: "Booking" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function BookingsPage({ searchParams }: { searchParams: SP }) {
  await requireStaff();
  const sp = await searchParams;
  const status = one(sp.status);
  const filters = {
    status: isBookingStatus(status) ? status : undefined,
    q: one(sp.q),
    from: one(sp.from),
    to: one(sp.to),
    page: Number(one(sp.page) ?? 1) || 1,
  };
  const db = getDb()!;
  const timer = createTimer("bookings_list");
  const [{ rows, total, page }, counts] = await timer.step("queries", () => Promise.all([listBookings(db, filters), bookingStatusCounts(db)]));
  timer.done("ok");

  return (
    <>
      {one(sp.akses) === "ditolak" && (
        <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Halaman tadi hanya untuk owner.
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Booking</h1>
        <p className="text-sm text-ink-muted">
          Menunggu konfirmasi: <strong className="text-ink">{counts.pending_confirmation ?? 0}</strong>
        </p>
      </div>

      <nav aria-label="Filter status" className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/bookings" className={`rounded-full border px-3 py-1 ${!filters.status ? "border-brand bg-brand text-white" : "border-slate-300 bg-white"}`}>
          Semua
        </Link>
        {bookingStatuses
          .filter((s) => s !== "draft")
          .map((s) => (
            <Link
              key={s}
              href={`/admin/bookings?status=${s}`}
              className={`rounded-full border px-3 py-1 ${filters.status === s ? "border-brand bg-brand text-white" : "border-slate-300 bg-white"}`}
            >
              {bookingStatusLabels[s]} <span className="opacity-70">({counts[s] ?? 0})</span>
            </Link>
          ))}
      </nav>

      <form className="card mt-4 grid gap-3 p-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end" role="search">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        <label className="text-sm font-medium">
          Cari (nama, no. HP, nomor booking, area)
          <input name="q" defaultValue={filters.q} className="input mt-1" />
        </label>
        <label className="text-sm font-medium">
          Jadwal dari
          <input type="date" name="from" defaultValue={filters.from} className="input mt-1" />
        </label>
        <label className="text-sm font-medium">
          sampai
          <input type="date" name="to" defaultValue={filters.to} className="input mt-1" />
        </label>
        <button type="submit" className="btn-primary">
          Cari
        </button>
      </form>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="px-4 py-3">Booking</th>
              <th className="px-4 py-3">Pelanggan</th>
              <th className="px-4 py-3">Layanan</th>
              <th className="px-4 py-3">Jadwal</th>
              <th className="px-4 py-3 text-right">Estimasi</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                  Tidak ada booking yang cocok.
                </td>
              </tr>
            ) : (
              rows.map((b) => (
                <tr key={b.id} className="align-top hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/bookings/${b.reference}`} className="font-semibold text-brand hover:underline">
                      {b.reference}
                    </Link>
                    <p className="text-xs text-ink-muted">Masuk {fmtDateTime(b.created_at)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{b.customer_name || "–"}</p>
                    <p className="text-xs text-ink-muted">
                      {fmtPhone(b.phone_e164)} · {b.area || "–"}
                    </p>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-ink-muted">{b.items_summary}</td>
                  <td className="px-4 py-3">{fmtVisitDate(b.scheduled_date, b.scheduled_time)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{rupiah(b.estimated_total)}</td>
                  <td className="px-4 py-3">
                    <BookingStatusBadge status={b.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/bookings" params={{ status: filters.status, q: filters.q, from: filters.from, to: filters.to }} page={page} total={total} />
    </>
  );
}
