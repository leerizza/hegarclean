import { approveBookingMargin, updateAgreedTotal, updateBookingCosts, verifyDownPayment } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/ActionForm";
import { CompensationFields } from "@/components/admin/CompensationFields";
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
  // The form offers four schemes; anything else (e.g. team_percentage) starts from "per pekerjaan".
  const compType = comp?.type === "hourly" || comp?.type === "daily" || comp?.type === "percentage" ? comp.type : "fixed_per_job";
  const compRate = comp?.type === "fixed_per_job" ? comp.amount : comp?.type === "hourly" ? comp.ratePerHour : comp?.type === "daily" ? comp.ratePerDay : "";
  const compWorkers = (comp && "workers" in comp ? comp.workers : undefined) ?? 1;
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

      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded border border-line bg-line text-sm sm:grid-cols-3">
        <Stat label="Estimasi awal (website)" value={rupiah(f.estimatedTotal)} />
        <Stat
          label="Total akhir disepakati"
          value={rupiah(f.agreedTotal)}
          strong
          note={f.agreedTotalSetAt ? `${f.agreedTotalSetByName ?? "Staf"} · ${fmtDateTime(f.agreedTotalSetAt)}` : undefined}
        />
        <Stat label="DP minimal (50%)" value={rupiah(ev.requiredDownPayment)} />
        <Stat
          label="DP terverifikasi"
          value={rupiah(f.downPaymentAmount)}
          strong
          note={f.downPaymentVerifiedAt ? `${f.downPaymentVerifiedByName ?? "Staf"} · ${fmtDateTime(f.downPaymentVerifiedAt)}` : undefined}
        />
        <Stat label="Total HPP" value={p ? rupiah(p.totalHpp) : "–"} />
        <Stat
          label={`Margin kontribusi (target ${formatMargin(TARGET_MARGIN_BPS)})`}
          value={p ? formatMargin(p.contributionMarginBps) : "–"}
          strong
          tone={belowTarget ? "bad" : undefined}
        />
      </dl>
      {f.approval && (
        <p className="mt-2 text-xs text-ink-muted">
          Persetujuan owner terakhir: {f.approval.approvedByName ?? "owner"}, {fmtDateTime(f.approval.approvedAt)}, untuk total {rupiah(f.approval.agreedTotal)}{" "}
          dan HPP {rupiah(f.approval.totalHpp)}
          {ev.marginApproved ? "" : " (tidak berlaku lagi karena angka berubah)"}. Alasan: {f.approval.reason}
        </p>
      )}

      {!editable ? (
        <p className="mt-4 text-sm text-ink-muted">Total, DP, dan HPP terkunci setelah booking dikonfirmasi.</p>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <ActionForm action={updateAgreedTotal} submitLabel="Simpan total akhir" className="space-y-3 rounded border border-line p-4">
              <input type="hidden" name="reference" value={reference} />
              <label className="block text-sm font-medium">
                Total akhir disepakati (Rp)
                <input name="agreed_total" inputMode="numeric" required defaultValue={f.agreedTotal ?? ""} placeholder="mis. 250000" className="input num mt-1 text-right" />
                <span className="mt-1 block text-xs font-normal text-ink-muted">Harga final yang sudah disetujui pelanggan.</span>
              </label>
            </ActionForm>

            <ActionForm action={verifyDownPayment} submitLabel="Catat DP terverifikasi" className="space-y-3 rounded border border-line p-4">
              <input type="hidden" name="reference" value={reference} />
              <label className="block text-sm font-medium">
                DP yang sudah masuk (Rp)
                <input name="amount" inputMode="numeric" required defaultValue={f.downPaymentAmount ?? ""} className="input num mt-1 text-right" />
                <span className="mt-1 block text-xs font-normal text-ink-muted">Isi hanya setelah dana DP benar-benar diterima.</span>
              </label>
            </ActionForm>
          </div>

          <ActionForm action={updateBookingCosts} submitLabel="Simpan HPP" className="space-y-5 rounded border border-line p-4">
            <input type="hidden" name="reference" value={reference} />
            <CompensationFields type={compType} rate={compRate} workers={compWorkers} duration={compDuration} pct={compPct} />
            <fieldset>
              <legend className="text-sm font-bold">Biaya langsung</legend>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {(
                  [
                    ["transport", "Transport (Rp)", f.costs?.transport],
                    ["fuel", "BBM (Rp)", f.costs?.fuel],
                    ["parking", "Parkir (Rp)", f.costs?.parking],
                    ["toll", "Tol (Rp)", f.costs?.toll],
                    ["materials", "Bahan (Rp)", f.costs?.materials],
                    ["equipment", "Penyusutan alat (Rp)", f.costs?.equipmentDepreciation],
                    ["fee_fixed", "Biaya transfer (Rp)", f.costs?.paymentFeeFixed],
                    ["other", "Lain-lain (Rp)", f.costs?.other],
                  ] as const
                ).map(([name, label, value]) => (
                  <label key={name} className="block min-w-0 text-sm font-medium">
                    <span className="block truncate" title={label}>
                      {label}
                    </span>
                    <input name={name} inputMode="numeric" defaultValue={value ?? ""} placeholder="0" className="input num mt-1 text-right" />
                  </label>
                ))}
                <label className="block min-w-0 text-sm font-medium">
                  <span className="block truncate">Biaya pembayaran (%)</span>
                  <input name="fee_pct" inputMode="decimal" defaultValue={f.costs ? f.costs.paymentFeeBps / 100 : ""} placeholder="0" className="input num mt-1 text-right" />
                </label>
              </div>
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

function Stat({ label, value, note, strong, tone }: { label: string; value: string; note?: string; strong?: boolean; tone?: "bad" }) {
  return (
    <div className="min-w-0 bg-white p-3">
      <dt className="truncate text-xs text-ink-muted" title={label}>
        {label}
      </dt>
      <dd className="mt-1">
        <span className={`num block text-base ${strong ? "font-bold" : ""} ${tone === "bad" ? "text-red-700" : "text-ink"}`}>{value}</span>
        {note && <span className="mt-0.5 block truncate text-xs text-ink-muted">{note}</span>}
      </dd>
    </div>
  );
}
