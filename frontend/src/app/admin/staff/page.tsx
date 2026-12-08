import { ActionForm } from "@/components/admin/ActionForm";
import { fmtDateTime } from "@/components/admin/format";
import { listStaff } from "@/server/admin/staff";
import { roleLabels } from "@/server/admin/workflow";
import { requireStaff } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { addStaffMember, updateStaffMember } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staf" };

const roles = ["owner", "admin", "staff"] as const;

export default async function StaffPage() {
  const me = await requireStaff("manage_staff");
  const members = await listStaff(getDb()!);

  return (
    <>
      <h1 className="text-2xl font-bold">Staf</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-muted">
        Owner: semua akses termasuk menu ini. Admin: mengubah booking dan leads. Staf: hanya melihat.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:col-span-2">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Login terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id} className={`align-top ${m.active ? "" : "opacity-60"}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {m.name} {m.id === me.id && <span className="text-xs text-ink-muted">(Anda)</span>}
                    </p>
                    <p className="text-xs text-ink-muted">{m.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <ActionForm action={updateStaffMember} submitLabel="Ubah" className="flex flex-wrap items-center gap-2 [&_button]:min-h-9 [&_button]:px-3">
                      <input type="hidden" name="id" value={m.id} />
                      <label className="sr-only" htmlFor={`role-${m.id}`}>
                        Peran {m.name}
                      </label>
                      <select id={`role-${m.id}`} name="role" defaultValue={m.role} className="input py-1.5 text-sm">
                        {roles.map((r) => (
                          <option key={r} value={r}>
                            {roleLabels[r]}
                          </option>
                        ))}
                      </select>
                    </ActionForm>
                  </td>
                  <td className="px-4 py-3">
                    <ActionForm action={updateStaffMember} submitLabel={m.active ? "Nonaktifkan" : "Aktifkan"} className="flex flex-col items-start gap-1 [&_button]:min-h-9 [&_button]:px-3">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="active" value={m.active ? "false" : "true"} />
                      <span className="text-xs">{m.active ? "Aktif" : "Nonaktif"}</span>
                    </ActionForm>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{m.lastLoginAt ? fmtDateTime(m.lastLoginAt) : "Belum pernah"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="space-y-6">
          <section className="card">
            <h2 className="text-lg font-bold">Tambah staf</h2>
            <ActionForm action={addStaffMember} submitLabel="Tambah" className="mt-3 space-y-3">
              <label className="block text-sm font-medium">
                Nama
                <input name="name" required maxLength={120} className="input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Email
                <input name="email" type="email" required className="input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Peran
                <select name="role" defaultValue="admin" className="input mt-1">
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {roleLabels[r]}
                    </option>
                  ))}
                </select>
              </label>
            </ActionForm>
          </section>
          <section className="card text-sm">
            <h2 className="text-lg font-bold">Membuat akun login</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink-muted">
              <li>Tambahkan staf di form di atas.</li>
              <li>
                Supabase → Authentication → Users → <strong>Add user</strong> → Create new user, dengan email yang sama dan password awal. Centang
                &ldquo;Auto Confirm User&rdquo;.
              </li>
              <li>Berikan email dan password itu ke staf secara langsung (bukan di grup).</li>
            </ol>
            <p className="mt-2 text-ink-muted">Menonaktifkan staf langsung memutus aksesnya ke dashboard.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
