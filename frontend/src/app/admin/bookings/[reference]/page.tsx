import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { BookingFinancePanel } from "@/components/admin/BookingFinancePanel";
import { BookingTeamPanel } from "@/components/admin/BookingTeamPanel";
import { BookingStatusBadge } from "@/components/admin/StatusBadge";
import { fmtDateTime, fmtPhone, fmtVisitDate, rupiah } from "@/components/admin/format";
import { buildWhatsAppUrl, templates } from "@/lib/whatsapp";
import { getBookingTeam } from "@/server/admin/assignments";
import { getBookingFinance } from "@/server/admin/booking-finance";
import { getBookingDetail } from "@/server/admin/bookings";
import { BOOKING_FINANCE_EDITABLE, bookingStatusLabels, can, nextBookingStatuses } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { updateBookingStatus } from "../../actions";

export const dynamic = "force-dynamic";

type Params = Promise<{ reference: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  return { title: (await params).reference };
}

const qty = (n: number) => (Number.isInteger(n) ? String(n) : n.toLocaleString("id-ID"));

export default async function BookingDetailPage({ params }: { params: Params }) {
  const staff = await requireStaff();
  const { reference } = await params;
  const detail = await getBookingDetail(getDb()!, reference);
  if (!detail) notFound();
  const { booking: b, items, history } = detail;
  // "Petugas ditugaskan" is set by saving a team in the Tim & jadwal panel, not picked by hand.
  const next = nextBookingStatuses(b.status).filter((s) => s !== "assigned");
  const canEdit = can(staff.role, "update_bookings");
  const canFinance = can(staff.role, "view_finance");
  const [finance, team] = await Promise.all([canFinance ? getBookingFinance(getDb()!, reference) : null, getBookingTeam(getDb()!, reference)]);
  const firstName = (b.customer_name || "Pelanggan").split(" ")[0]!;
  // "Sudah kami konfirmasi" is only true once the booking passed the confirmation gate.
  const scheduleLocked = b.status === "confirmed" || b.status === "assigned" || b.status === "in_progress";
  const waConfirm =
    b.phone_e164 && b.scheduled_date && scheduleLocked
      ? buildWhatsAppUrl(
          templates.bookingConfirmation({
            customerName: firstName,
            reference: b.reference,
            date: fmtVisitDate(b.scheduled_date),
            time: b.scheduled_time ?? "-",
            total: finance?.agreedTotal ?? b.estimated_total,
          }),
          b.phone_e164,
        )
      : null;
  const waChat = b.phone_e164 ? buildWhatsAppUrl(`Halo Kak ${firstName}, kami dari Hegar Clean terkait booking ${b.reference}.`, b.phone_e164) : null;
  const acquisition = Object.entries(b.acquisition ?? {}).filter(([, v]) => v);

  return (
    <>
      <Link href="/admin/bookings" className="text-sm text-brand hover:underline">
        ← Semua booking
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{b.reference}</h1>
        <BookingStatusBadge status={b.status} />
      </div>
      <p className="text-sm text-ink-muted">Masuk {fmtDateTime(b.created_at)} · terakhir diubah {fmtDateTime(b.updated_at)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card" aria-labelledby="pelanggan">
            <h2 id="pelanggan" className="text-lg font-bold">
              Pelanggan & lokasi
            </h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-muted">Nama</dt>
                <dd className="font-medium">{b.customer_name || "–"}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">WhatsApp</dt>
                <dd className="font-medium">{fmtPhone(b.phone_e164)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Area</dt>
                <dd>{b.area || "–"}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Jadwal</dt>
                <dd>{fmtVisitDate(b.scheduled_date, b.scheduled_time)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-muted">Alamat / patokan</dt>
                <dd>{b.address || "–"}</dd>
              </div>
            </dl>
            {(waChat || waConfirm) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {waChat && (
                  <a href={waChat} target="_blank" rel="noopener noreferrer" className="btn-wa min-h-9 px-4">
                    Chat pelanggan
                  </a>
                )}
                {waConfirm && (
                  <a href={waConfirm} target="_blank" rel="noopener noreferrer" className="btn-outline min-h-9 px-4">
                    Kirim konfirmasi jadwal
                  </a>
                )}
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="rincian">
            <h2 id="rincian" className="text-lg font-bold">
              Rincian estimasi
            </h2>
            <table className="mt-3 w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {items.map((i, n) => (
                  <tr key={n}>
                    <td className="py-2 pr-3">
                      {i.label}
                      <span className="block text-xs text-ink-muted">{i.service_name}</span>
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3 text-ink-muted">
                      {qty(i.quantity)} {i.unit ?? ""} × {rupiah(i.unit_price)}
                    </td>
                    <td className="py-2 text-right font-medium">{rupiah(i.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal layanan</dt>
                <dd>{rupiah(b.service_subtotal)}</dd>
              </div>
              {b.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Diskon</dt>
                  <dd>−{rupiah(b.discount)}</dd>
                </div>
              )}
              {b.surcharge_total > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Biaya tambahan</dt>
                  <dd>{rupiah(b.surcharge_total)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-muted">Transport</dt>
                <dd>{b.transport_status === "free" ? "Gratis" : b.transport_fee !== null ? rupiah(b.transport_fee) : "Dikonfirmasi admin"}</dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>Estimasi total</dt>
                <dd>{rupiah(b.estimated_total)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-ink-muted">Harga dihitung server saat booking masuk dan tidak berubah walau daftar harga diperbarui.</p>
          </section>

          {team && (
            <BookingTeamPanel
              booking={b}
              team={team}
              items={items.map((i) => `${i.label} ×${qty(i.quantity)}`)}
              canAssign={can(staff.role, "manage_team")}
              canReschedule={canEdit}
            />
          )}

          {finance && (
            <BookingFinancePanel
              reference={b.reference}
              finance={finance}
              editable={canEdit && BOOKING_FINANCE_EDITABLE.includes(b.status)}
              canApproveMargin={can(staff.role, "approve_margin")}
            />
          )}

          <section className="card" aria-labelledby="riwayat">
            <h2 id="riwayat" className="text-lg font-bold">
              Riwayat status
            </h2>
            <ol className="mt-3 space-y-3 text-sm">
              {history.map((h, n) => (
                <li key={n} className="border-l-2 border-slate-200 pl-3">
                  <p>
                    {h.from_status === h.to_status ? (
                      <strong>Jadwal diubah</strong>
                    ) : (
                      <>
                        <strong>{bookingStatusLabels[h.to_status]}</strong>
                        {h.from_status && <span className="text-ink-muted"> (dari {bookingStatusLabels[h.from_status]})</span>}
                      </>
                    )}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {fmtDateTime(h.changed_at)} · {h.changed_by === "website" ? "Website" : (h.changed_by_name ?? "Staf")}
                  </p>
                  {h.reason && <p className="mt-1 whitespace-pre-line">{h.reason}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card" aria-labelledby="ubah-status">
            <h2 id="ubah-status" className="text-lg font-bold">
              Ubah status
            </h2>
            {!canEdit ? (
              <p className="mt-2 text-sm text-ink-muted">Hanya owner dan admin yang bisa mengubah status.</p>
            ) : next.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Booking sudah selesai.</p>
            ) : (
              <ActionForm action={updateBookingStatus} submitLabel="Simpan status" className="mt-3 space-y-3">
                <input type="hidden" name="reference" value={b.reference} />
                <input type="hidden" name="expected" value={b.status} />
                <label className="block text-sm font-medium">
                  Status baru
                  <select name="to" required className="input mt-1" defaultValue="">
                    <option value="" disabled>
                      Pilih…
                    </option>
                    {next.map((s) => (
                      <option key={s} value={s}>
                        {bookingStatusLabels[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-sm font-medium">
                    Tanggal
                    <input type="date" name="date" defaultValue={b.scheduled_date ?? ""} className="input mt-1" />
                  </label>
                  <label className="block text-sm font-medium">
                    Jam
                    <input type="time" name="time" defaultValue={b.scheduled_time ?? ""} className="input mt-1" />
                  </label>
                </div>
                <label className="block text-sm font-medium">
                  Catatan
                  <textarea name="reason" rows={3} maxLength={1000} className="input mt-1" />
                  <span className="mt-1 block text-xs font-normal text-ink-muted">Wajib saat membatalkan atau membuka kembali booking.</span>
                </label>
                <p className="text-xs text-ink-muted">
                  &ldquo;Dikonfirmasi&rdquo; mengunci jadwal: perlu tanggal, total akhir, DP minimal 50% yang sudah diverifikasi, HPP lengkap, dan margin
                  minimal 40% atau persetujuan owner.
                </p>
              </ActionForm>
            )}
          </section>

          {acquisition.length > 0 && (
            <section className="card text-sm" aria-labelledby="sumber">
              <h2 id="sumber" className="text-lg font-bold">
                Sumber
              </h2>
              <dl className="mt-2 space-y-1">
                {acquisition.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="truncate">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
