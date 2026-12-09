import { approveBookingMargin, updateAgreedTotal, updateBookingCosts, verifyDownPayment } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/ActionForm";
import { fmtDateTime, rupiah } from "@/components/admin/format";
import type { BookingFinance } from "@/server/admin/booking-finance";
import { formatMargin, TARGET_MARGIN_BPS } from "@/server/admin/confirmation";

/**
 * Internal: agreed total, verified down payment, HPP and margin for one booking.
 * Rendered only for roles with `view_finance`; never on customer pages.
 */
export function BookingFinancePanel({
  reference,
  finance: f,
  editable,
  canApproveMargin,
}: {
  reference: string;
  finance: BookingFinance;
  editable: boolean;
  canApproveMargin: boolean;
}) {
  const ev = f.evaluation;
  const p = ev.profitability;
  const comp = f.costs?.compensation;
  const compType = comp?.type ?? "fixed_per_job";
  const compRate = comp?.type === "fixed_per_job" ? comp.amount : comp?.type === "hourly" ? comp.ratePerHour : comp?.type === "daily" ? comp.ratePerDay : "";
  const compWorkers = comp && "workers" in comp ? comp.workers : 1;
  const compDuration = comp?.type === "hourly" ? comp.hours : comp?.type === "daily" ? comp.days : "";
  const compPct = comp?.type === "percentage" ? comp.bps / 100 : "";
  const belowTarget = p !== null && !p.meetsTarget;

  return (
    <section className="card" aria-labelledby="pembayaran">
      <h2 id="pembayaran" className="text-lg font-bold">
        Pembayaran & HPP
      </h2>
      <p className="mt-1 text-xs text-ink-muted">Internal. HPP, upah, dan margin tidak pernah tampil ke pelanggan.</p>

      <h3 className="mt-4 text-sm font-bold">Syarat konfirmasi</h3>
      {ev.ok ? (
        <p role="status" className="mt-1 rounded bg-emerald-50 p-2 text-sm text-emerald-800">
          Semua syarat terpenuhi. Booking bisa dikonfirmasi.
        </p>
      ) : (
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-amber-900">
          {ev.issues.map((i) => (
            <li key={i.code}>{i.message}</li>
          ))}
        </ul>
      )}

      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Estimasi awal (website)</dt>
          <dd>{rupiah(f.estimatedTotal)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Total akhir disepakati</dt>
          <dd className="font-semibold">{rupiah(f.agreedTotal)}</dd>
        </div>
        {f.agreedTotalSetAt && (
          <p className="text-xs text-ink-muted">
            Diisi {f.agreedTotalSetByName ?? "staf"} · {fmtDateTime(f.agreedTotalSetAt)}
          </p>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">DP minimal (50%)</dt>
          <dd>{rupiah(ev.requiredDownPayment)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">DP terverifikasi</dt>
          <dd className="font-semibold">{rupiah(f.downPaymentAmount)}</dd>
        </div>
        {f.downPaymentVerifiedAt && (
          <p className="text-xs text-ink-muted">
            Diverifikasi {f.downPaymentVerifiedByName ?? "staf"} · {fmtDateTime(f.downPaymentVerifiedAt)}
          </p>
        )}
        {p && (
          <>
            <div className="flex justify-between gap-3 border-t border-slate-200 pt-1">
              <dt className="text-ink-muted">Total HPP</dt>
              <dd>{rupiah(p.totalHpp)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Margin kontribusi</dt>
              <dd className={belowTarget ? "font-semibold text-red-700" : "font-semibold"}>
                {formatMargin(p.contributionMarginBps)} <span className="font-normal text-ink-muted">(target {formatMargin(TARGET_MARGIN_BPS)})</span>
              </dd>
            </div>
          </>
        )}
        {f.approval && (
          <p className="text-xs text-ink-muted">
            Persetujuan owner terakhir: {f.approval.approvedByName ?? "owner"}, {fmtDateTime(f.approval.approvedAt)}, untuk total {rupiah(f.approval.agreedTotal)}{" "}
            dan HPP {rupiah(f.approval.totalHpp)}
            {ev.marginApproved ? "" : " (tidak berlaku lagi karena angka berubah)"}. Alasan: {f.approval.reason}
          </p>
        )}
      </dl>

      {!editable ? (
        <p className="mt-4 text-sm text-ink-muted">Total, DP, dan HPP terkunci setelah booking dikonfirmasi.</p>
      ) : (
        <div className="mt-4 space-y-5">
          <ActionForm action={updateAgreedTotal} submitLabel="Simpan total akhir" className="space-y-2">
            <input type="hidden" name="reference" value={reference} />
            <label className="block text-sm font-medium">
              Total akhir disepakati (Rp)
              <input name="agreed_total" inputMode="numeric" required defaultValue={f.agreedTotal ?? ""} placeholder="mis. 250000" className="input mt-1" />
            </label>
          </ActionForm>

          <ActionForm action={verifyDownPayment} submitLabel="Catat DP terverifikasi" className="space-y-2">
            <input type="hidden" name="reference" value={reference} />
            <label className="block text-sm font-medium">
              Nominal DP yang sudah masuk (Rp)
              <input name="amount" inputMode="numeric" required defaultValue={f.downPaymentAmount ?? ""} className="input mt-1" />
              <span className="mt-1 block text-xs font-normal text-ink-muted">Isi hanya setelah dana DP benar-benar diterima.</span>
            </label>
          </ActionForm>

          <ActionForm action={updateBookingCosts} submitLabel="Simpan HPP" className="space-y-2">
            <input type="hidden" name="reference" value={reference} />
            <fieldset className="space-y-2">
              <legend className="text-sm font-bold">Upah petugas (sesuai kesepakatan)</legend>
              <label className="block text-sm font-medium">
                Skema
                <select name="comp_type" defaultValue={compType} className="input mt-1">
                  <option value="fixed_per_job">Per pekerjaan</option>
                  <option value="hourly">Per jam</option>
                  <option value="daily">Per hari</option>
                  <option value="percentage">Komisi % dari total</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm font-medium">
                  Upah per petugas (Rp)
                  <input name="comp_rate" inputMode="numeric" defaultValue={compRate} className="input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Jumlah petugas
                  <input name="comp_workers" inputMode="numeric" defaultValue={compWorkers} className="input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Jam / hari
                  <input name="comp_duration" inputMode="decimal" defaultValue={compDuration} className="input mt-1" />
                </label>
                <label className="block text-sm font-medium">
                  Komisi (%)
                  <input name="comp_pct" inputMode="decimal" defaultValue={compPct} className="input mt-1" />
                </label>
              </div>
              <p className="text-xs text-ink-muted">Per pekerjaan: upah × petugas. Per jam/hari: upah × jam/hari × petugas. Komisi: persen dari total akhir.</p>
            </fieldset>
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-1 text-sm font-bold">Biaya langsung (Rp)</legend>
              {(
                [
                  ["transport", "Transport", f.costs?.transport],
                  ["fuel", "BBM", f.costs?.fuel],
                  ["parking", "Parkir", f.costs?.parking],
                  ["toll", "Tol", f.costs?.toll],
                  ["materials", "Bahan", f.costs?.materials],
                  ["equipment", "Penyusutan alat", f.costs?.equipmentDepreciation],
                  ["fee_fixed", "Biaya transfer tetap", f.costs?.paymentFeeFixed],
                  ["other", "Lain-lain", f.costs?.other],
                ] as const
              ).map(([name, label, value]) => (
                <label key={name} className="block text-sm font-medium">
                  {label}
                  <input name={name} inputMode="numeric" defaultValue={value ?? ""} placeholder="0" className="input mt-1" />
                </label>
              ))}
              <label className="block text-sm font-medium">
                Biaya pembayaran (%)
                <input name="fee_pct" inputMode="decimal" defaultValue={f.costs ? f.costs.paymentFeeBps / 100 : ""} placeholder="0" className="input mt-1" />
              </label>
            </fieldset>
          </ActionForm>

          {belowTarget && !ev.marginApproved && (
            <div className="rounded border border-amber-300 bg-amber-50 p-3">
              <p className="text-sm font-bold text-amber-900">Margin di bawah target</p>
              {canApproveMargin ? (
                <ActionForm action={approveBookingMargin} submitLabel="Setujui margin ini" className="mt-2 space-y-2">
                  <input type="hidden" name="reference" value={reference} />
                  <label className="block text-sm font-medium">
                    Alasan persetujuan owner
                    <textarea name="reason" rows={3} required minLength={5} maxLength={1000} className="input mt-1" />
                  </label>
                </ActionForm>
              ) : (
                <p className="mt-1 text-sm text-amber-900">Minta owner menyetujui margin ini di halaman booking, atau sesuaikan total akhir/HPP.</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
