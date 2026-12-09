import { ActionForm } from "@/components/admin/ActionForm";
import { fmtPhone, fmtVisitDate } from "@/components/admin/format";
import { SKILLS, addDays, skillLabel, todayJakarta } from "@/server/admin/scheduling";
import { listEmployees, listTimeOff, type Employee } from "@/server/admin/team";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { addTeamMember, addTeamTimeOff, removeTeamTimeOff, updateTeamMember } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tim lapangan" };

function EmployeeFields({ e, idPrefix }: { e?: Employee; idPrefix: string }) {
  return (
    <>
      <label className="block text-sm font-medium">
        Nama
        <input name="name" required maxLength={120} defaultValue={e?.name} className="input mt-1" />
      </label>
      <label className="block text-sm font-medium">
        WhatsApp <span className="font-normal text-ink-muted">(untuk kirim detail tugas)</span>
        <input name="phone" inputMode="tel" defaultValue={e?.phone_e164 ? fmtPhone(e.phone_e164) : ""} placeholder="0812-3456-7890" className="input mt-1" />
      </label>
      <fieldset>
        <legend className="text-sm font-medium">Keahlian</legend>
        <div className="mt-1 grid gap-1 sm:grid-cols-2">
          {SKILLS.map((s) => (
            <label key={s.id} htmlFor={`${idPrefix}-${s.id}`} className="flex items-center gap-2 text-sm">
              <input id={`${idPrefix}-${s.id}`} type="checkbox" name="skills" value={s.id} defaultChecked={e?.skills.includes(s.id)} className="h-4 w-4" />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-medium">
        Catatan
        <textarea name="notes" rows={2} maxLength={500} defaultValue={e?.notes ?? ""} className="input mt-1" />
      </label>
    </>
  );
}

export default async function TeamPage() {
  await requireStaff("manage_team");
  const db = getDb()!;
  const today = todayJakarta();
  const [employees, timeOff] = await Promise.all([listEmployees(db), listTimeOff(db, { from: today, to: addDays(today, 365) })]);
  const active = employees.filter((e) => e.active);

  return (
    <>
      <h1 className="text-2xl font-bold">Tim lapangan</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-muted">
        Petugas yang dikirim ke lokasi pelanggan. Mereka tidak perlu akun login. Keahlian dipakai untuk menandai petugas yang cocok saat menugaskan booking.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section aria-labelledby="daftar-tim" className="rounded-2xl border border-slate-200 bg-white">
            <h2 id="daftar-tim" className="sr-only">
              Daftar petugas
            </h2>
            {employees.length === 0 ? (
              <p className="p-6 text-sm text-ink-muted">Belum ada petugas. Tambahkan lewat form di samping.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <li key={e.id} className={`p-4 ${e.active ? "" : "opacity-60"}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">
                        {e.name} {!e.active && <span className="text-xs text-ink-muted">(nonaktif)</span>}
                      </p>
                      <p className="text-sm text-ink-muted">{fmtPhone(e.phone_e164)}</p>
                    </div>
                    <p className="mt-1 text-sm text-ink-muted">{e.skills.length ? e.skills.map(skillLabel).join(" · ") : "Keahlian belum diisi"}</p>
                    {e.notes && <p className="mt-1 text-sm">{e.notes}</p>}
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-medium text-brand">Ubah data</summary>
                      <ActionForm action={updateTeamMember} submitLabel="Simpan" className="mt-3 space-y-3">
                        <input type="hidden" name="id" value={e.id} />
                        <EmployeeFields e={e} idPrefix={`e-${e.id}`} />
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <input type="hidden" name="active" value="false" />
                          <input type="checkbox" name="active" value="true" defaultChecked={e.active} className="h-4 w-4" />
                          Aktif (bisa ditugaskan)
                        </label>
                      </ActionForm>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="cuti" className="card">
            <h2 id="cuti" className="text-lg font-bold">
              Cuti & libur mendatang
            </h2>
            {timeOff.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Tidak ada.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {timeOff.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      <strong>{t.employee_name}</strong> · {fmtVisitDate(t.start_date)}
                      {t.end_date !== t.start_date && ` – ${fmtVisitDate(t.end_date)}`}
                      {t.reason && <span className="text-ink-muted"> · {t.reason}</span>}
                    </span>
                    <ActionForm action={removeTeamTimeOff} submitLabel="Hapus" className="flex items-center gap-2 [&_button]:min-h-9 [&_button]:px-3">
                      <input type="hidden" name="id" value={t.id} />
                    </ActionForm>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card">
            <h2 className="text-lg font-bold">Tambah petugas</h2>
            <ActionForm action={addTeamMember} submitLabel="Tambah" className="mt-3 space-y-3">
              <EmployeeFields idPrefix="new" />
            </ActionForm>
          </section>

          <section className="card">
            <h2 className="text-lg font-bold">Catat cuti / libur</h2>
            {active.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Tambahkan petugas dulu.</p>
            ) : (
              <ActionForm action={addTeamTimeOff} submitLabel="Simpan" className="mt-3 space-y-3">
                <label className="block text-sm font-medium">
                  Petugas
                  <select name="employee" required defaultValue="" className="input mt-1">
                    <option value="" disabled>
                      Pilih…
                    </option>
                    {active.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-sm font-medium">
                    Mulai
                    <input type="date" name="start" required min={today} className="input mt-1" />
                  </label>
                  <label className="block text-sm font-medium">
                    Sampai
                    <input type="date" name="end" min={today} className="input mt-1" />
                  </label>
                </div>
                <label className="block text-sm font-medium">
                  Keterangan
                  <input name="reason" maxLength={200} placeholder="Cuti, sakit, libur…" className="input mt-1" />
                </label>
                <p className="text-xs text-ink-muted">Kosongkan &ldquo;Sampai&rdquo; untuk satu hari. Petugas yang sedang cuti tidak bisa ditugaskan.</p>
              </ActionForm>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
