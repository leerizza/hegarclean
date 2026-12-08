import Link from "next/link";
import { Pagination } from "@/components/admin/Pagination";
import { LeadStageBadge } from "@/components/admin/StatusBadge";
import { fmtDateTime, fmtPhone } from "@/components/admin/format";
import { leadStageCounts, listLeads } from "@/server/admin/leads";
import { isLeadStage, leadStageLabels, leadStages } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leads korporat" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function LeadsPage({ searchParams }: { searchParams: SP }) {
  await requireStaff();
  const sp = await searchParams;
  const stage = one(sp.stage);
  const filters = { stage: isLeadStage(stage) ? stage : undefined, q: one(sp.q), page: Number(one(sp.page) ?? 1) || 1 };
  const db = getDb()!;
  const [{ rows, total, page }, counts] = await Promise.all([listLeads(db, filters), leadStageCounts(db)]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Leads korporat</h1>
        <p className="text-sm text-ink-muted">
          Baru: <strong className="text-ink">{counts.new ?? 0}</strong>
        </p>
      </div>
      <nav aria-label="Filter tahap" className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/leads" className={`rounded-full border px-3 py-1 ${!filters.stage ? "border-brand bg-brand text-white" : "border-slate-300 bg-white"}`}>
          Semua
        </Link>
        {leadStages.map((s) => (
          <Link
            key={s}
            href={`/admin/leads?stage=${s}`}
            className={`rounded-full border px-3 py-1 ${filters.stage === s ? "border-brand bg-brand text-white" : "border-slate-300 bg-white"}`}
          >
            {leadStageLabels[s]} <span className="opacity-70">({counts[s] ?? 0})</span>
          </Link>
        ))}
      </nav>
      <form className="card mt-4 flex flex-wrap items-end gap-3 p-4" role="search">
        {filters.stage && <input type="hidden" name="stage" value={filters.stage} />}
        <label className="min-w-64 flex-1 text-sm font-medium">
          Cari (perusahaan, PIC, no. HP, lokasi, nomor)
          <input name="q" defaultValue={filters.q} className="input mt-1" />
        </label>
        <button type="submit" className="btn-primary">
          Cari
        </button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="px-4 py-3">Lead</th>
              <th className="px-4 py-3">Perusahaan</th>
              <th className="px-4 py-3">Kebutuhan</th>
              <th className="px-4 py-3">Tahap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-ink-muted">
                  Tidak ada lead yang cocok.
                </td>
              </tr>
            ) : (
              rows.map((l) => (
                <tr key={l.id} className="align-top hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${l.reference}`} className="font-semibold text-brand hover:underline">
                      {l.reference}
                    </Link>
                    <p className="text-xs text-ink-muted">Masuk {fmtDateTime(l.created_at)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{l.company_name}</p>
                    <p className="text-xs text-ink-muted">
                      {l.pic_name} · {fmtPhone(l.phone_e164)} · {l.business_category}
                    </p>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-ink-muted">
                    {l.requested_services.join(", ")}
                    <span className="block text-xs">{l.property_location}</span>
                  </td>
                  <td className="px-4 py-3">
                    <LeadStageBadge stage={l.stage} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/leads" params={{ stage: filters.stage, q: filters.q }} page={page} total={total} />
    </>
  );
}
