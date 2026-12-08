import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { LeadStageBadge } from "@/components/admin/StatusBadge";
import { fmtDateTime, fmtPhone } from "@/components/admin/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getLeadDetail } from "@/server/admin/leads";
import { can, leadStageLabels, leadStages } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { updateLeadStage } from "../../actions";

export const dynamic = "force-dynamic";

type Params = Promise<{ reference: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  return { title: (await params).reference };
}

export default async function LeadDetailPage({ params }: { params: Params }) {
  const staff = await requireStaff();
  const { reference } = await params;
  const detail = await getLeadDetail(getDb()!, reference);
  if (!detail) notFound();
  const { lead: l, history } = detail;
  const wa = buildWhatsAppUrl(
    `Halo Bapak/Ibu ${l.pic_name}, kami dari Hegar Clean terkait permintaan penawaran ${l.reference} untuk ${l.company_name}.`,
    l.phone_e164,
  );
  const fields: [string, string | null][] = [
    ["PIC", l.pic_name],
    ["WhatsApp", fmtPhone(l.phone_e164)],
    ["Email", l.email],
    ["Jenis usaha", l.business_category],
    ["Lokasi properti", l.property_location],
    ["Layanan", l.requested_services.join(", ")],
    ["Perkiraan jumlah", l.estimated_quantity],
    ["Frekuensi", l.frequency],
    ["Jadwal yang diinginkan", l.preferred_schedule],
  ];
  const acquisition = Object.entries(l.acquisition ?? {}).filter(([, v]) => v);

  return (
    <>
      <Link href="/admin/leads" className="text-sm text-brand hover:underline">
        ← Semua leads
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{l.company_name}</h1>
        <LeadStageBadge stage={l.stage} />
      </div>
      <p className="text-sm text-ink-muted">
        {l.reference} · masuk {fmtDateTime(l.created_at)}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <h2 className="text-lg font-bold">Kebutuhan</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {fields.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-ink-muted">{k}</dt>
                  <dd className="font-medium">{v || "–"}</dd>
                </div>
              ))}
            </dl>
            {l.notes && (
              <div className="mt-4 text-sm">
                <p className="text-ink-muted">Catatan dari pelanggan</p>
                <p className="mt-1 whitespace-pre-line">{l.notes}</p>
              </div>
            )}
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa mt-4 min-h-9 px-4">
              Chat PIC
            </a>
          </section>

          <section className="card">
            <h2 className="text-lg font-bold">Riwayat tahap</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Belum ada perubahan sejak lead masuk.</p>
            ) : (
              <ol className="mt-3 space-y-3 text-sm">
                {history.map((h, n) => (
                  <li key={n} className="border-l-2 border-slate-200 pl-3">
                    <p>
                      <strong>{leadStageLabels[h.to_stage]}</strong>
                      {h.from_stage && <span className="text-ink-muted"> (dari {leadStageLabels[h.from_stage]})</span>}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {fmtDateTime(h.changed_at)} · {h.changed_by_name ?? "Staf"}
                    </p>
                    {h.reason && <p className="mt-1 whitespace-pre-line">{h.reason}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card">
            <h2 className="text-lg font-bold">Ubah tahap</h2>
            {!can(staff.role, "update_leads") ? (
              <p className="mt-2 text-sm text-ink-muted">Hanya owner dan admin yang bisa mengubah tahap.</p>
            ) : (
              <ActionForm action={updateLeadStage} submitLabel="Simpan tahap" className="mt-3 space-y-3">
                <input type="hidden" name="reference" value={l.reference} />
                <input type="hidden" name="expected" value={l.stage} />
                <label className="block text-sm font-medium">
                  Tahap baru
                  <select name="to" required className="input mt-1" defaultValue="">
                    <option value="" disabled>
                      Pilih…
                    </option>
                    {leadStages
                      .filter((s) => s !== l.stage)
                      .map((s) => (
                        <option key={s} value={s}>
                          {leadStageLabels[s]}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Catatan
                  <textarea name="reason" rows={3} maxLength={1000} className="input mt-1" />
                  <span className="mt-1 block text-xs font-normal text-ink-muted">Wajib saat menandai batal atau membuka kembali.</span>
                </label>
              </ActionForm>
            )}
          </section>
          {acquisition.length > 0 && (
            <section className="card text-sm">
              <h2 className="text-lg font-bold">Sumber</h2>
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
