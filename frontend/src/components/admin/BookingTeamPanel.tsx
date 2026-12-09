import Link from "next/link";
import { rescheduleBookingVisit, updateBookingTeam } from "@/app/admin/actions";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { ASSIGNABLE, type BookingTeam } from "@/server/admin/assignments";
import { endTime, fmtDuration, jobMessage, outsideWorkday, skillLabel } from "@/server/admin/scheduling";
import type { BookingStatus } from "@/server/admin/workflow";
import { schedulingPolicy } from "@/config/rules";
import { ActionForm } from "./ActionForm";
import { fmtVisitDate } from "./format";

export interface TeamPanelBooking {
  reference: string;
  status: BookingStatus;
  scheduled_date: string | null;
  scheduled_time: string | null;
  customer_name: string | null;
  phone_e164: string | null;
  area: string | null;
  address: string | null;
}

export function BookingTeamPanel({
  booking: b,
  team,
  items,
  canAssign,
  canReschedule,
}: {
  booking: TeamPanelBooking;
  team: BookingTeam;
  items: string[];
  canAssign: boolean;
  canReschedule: boolean;
}) {
  const assignable = ASSIGNABLE.includes(b.status);
  const duration = team.durationMinutes ?? schedulingPolicy.defaultDurationMinutes;
  const memberIds = new Set(team.members.map((m) => m.employee_id));
  const lead = team.members.find((m) => m.is_lead)?.employee_id;
  const ready = assignable && !!b.scheduled_date && !!b.scheduled_time;
  const message =
    ready && team.members.length
      ? jobMessage({
          reference: b.reference,
          dateLabel: fmtVisitDate(b.scheduled_date),
          start: b.scheduled_time!,
          durationMinutes: duration,
          customerName: b.customer_name,
          customerPhone: b.phone_e164,
          area: b.area,
          address: b.address,
          items,
          team: team.members.map((m) => ({ name: m.name, isLead: m.is_lead })),
        })
      : null;

  return (
    <section className="card" aria-labelledby="tim">
      <h2 id="tim" className="text-lg font-bold">
        Tim & jadwal
      </h2>
      <p className="mt-1 text-sm">
        {fmtVisitDate(b.scheduled_date, b.scheduled_time)}
        {b.scheduled_time && team.durationMinutes && (
          <span className="text-ink-muted">
            {" "}
            – {endTime(b.scheduled_time, team.durationMinutes)} (perkiraan {fmtDuration(team.durationMinutes)})
          </span>
        )}
      </p>
      {b.scheduled_time && team.durationMinutes && outsideWorkday(b.scheduled_time, team.durationMinutes) && (
        <p className="mt-1 text-sm text-amber-800">
          Di luar jam kerja {schedulingPolicy.workdayStart}–{schedulingPolicy.workdayEnd}. Pastikan tim bersedia.
        </p>
      )}

      {team.members.length > 0 ? (
        <ul className="mt-3 space-y-2 text-sm">
          {team.members.map((m) => (
            <li key={m.employee_id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{m.name}</strong>
                {m.is_lead && <span className="text-ink-muted"> · ketua tim</span>}
              </span>
              {message && m.phone_e164 && (
                <a href={buildWhatsAppUrl(message, m.phone_e164)} target="_blank" rel="noopener noreferrer" className="btn-outline min-h-9 px-3">
                  Kirim tugas ke {m.name.split(" ")[0]}
                </a>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">
          {assignable ? "Belum ada petugas." : "Tim bisa ditugaskan setelah booking dikonfirmasi (DP sudah diverifikasi)."}
        </p>
      )}

      {canAssign && assignable && !ready && <p className="mt-3 text-sm text-amber-800">Isi jam kunjungan dulu (lewat &ldquo;Pindah jadwal&rdquo;).</p>}

      {canAssign && ready && (
        <details className="mt-4" open={team.members.length === 0}>
          <summary className="cursor-pointer text-sm font-medium text-brand">{team.members.length ? "Ubah tim" : "Pilih tim"}</summary>
          {team.candidates.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">
              Belum ada petugas aktif. Tambahkan di menu <Link href="/admin/tim" className="text-brand underline">Tim</Link>.
            </p>
          ) : (
            <ActionForm action={updateBookingTeam} submitLabel="Simpan tim" className="mt-3 space-y-3">
              <input type="hidden" name="reference" value={b.reference} />
              <input type="hidden" name="expected" value={b.status} />
              <label className="block text-sm font-medium">
                Perkiraan durasi (jam)
                <input
                  name="duration"
                  inputMode="decimal"
                  required
                  defaultValue={String(duration / 60).replace(".", ",")}
                  className="input mt-1 max-w-32"
                />
                <span className="mt-1 block text-xs font-normal text-ink-muted">
                  Ditambah {schedulingPolicy.travelBufferMinutes} menit perjalanan saat mengecek bentrok jadwal.
                </span>
              </label>
              <fieldset>
                <legend className="text-sm font-medium">Petugas · ketua tim</legend>
                <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {team.candidates.map((c) => {
                    const blocked = c.onLeave || c.clashes.length > 0;
                    const id = `emp-${c.id}`;
                    return (
                      <li key={c.id} className="flex flex-wrap items-start gap-3 p-2.5 text-sm">
                        <input
                          id={id}
                          type="checkbox"
                          name="employee"
                          value={c.id}
                          defaultChecked={memberIds.has(c.id)}
                          disabled={blocked && !memberIds.has(c.id)}
                          className="mt-0.5 h-4 w-4"
                        />
                        <label htmlFor={id} className="min-w-0 flex-1">
                          <span className="font-medium">{c.name}</span>
                          <span className="block text-xs text-ink-muted">{c.skills.length ? c.skills.map(skillLabel).join(" · ") : "Keahlian belum diisi"}</span>
                          {c.onLeave && <span className="block text-xs font-medium text-red-700">Cuti/libur di tanggal ini</span>}
                          {c.clashes.length > 0 && <span className="block text-xs font-medium text-red-700">Bentrok dengan {c.clashes.join(", ")}</span>}
                          {!blocked && c.missingSkills.length > 0 && (
                            <span className="block text-xs text-amber-800">Belum tercatat bisa: {c.missingSkills.map(skillLabel).join(", ")}</span>
                          )}
                        </label>
                        <label className="flex items-center gap-1 text-xs text-ink-muted">
                          <input type="radio" name="lead" value={c.id} defaultChecked={lead === c.id} className="h-4 w-4" />
                          Ketua
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
              <p className="text-xs text-ink-muted">
                Status menjadi &ldquo;Petugas ditugaskan&rdquo; setelah tim disimpan. Kosongkan semua centang untuk melepas tim. Tanpa pilihan ketua, petugas pertama
                menjadi ketua.
              </p>
            </ActionForm>
          )}
        </details>
      )}

      {canReschedule && assignable && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-brand">Pindah jadwal</summary>
          <ActionForm action={rescheduleBookingVisit} submitLabel="Pindahkan" className="mt-3 space-y-3">
            <input type="hidden" name="reference" value={b.reference} />
            <input type="hidden" name="expected" value={b.status} />
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-medium">
                Tanggal
                <input type="date" name="date" required defaultValue={b.scheduled_date ?? ""} className="input mt-1" />
              </label>
              <label className="block text-sm font-medium">
                Jam
                <input type="time" name="time" required defaultValue={b.scheduled_time ?? ""} className="input mt-1" />
              </label>
            </div>
            <label className="block text-sm font-medium">
              Alasan
              <textarea name="reason" rows={2} required maxLength={1000} className="input mt-1" placeholder="Permintaan pelanggan, cuaca, …" />
            </label>
            <p className="text-xs text-ink-muted">Tim ikut pindah. Ditolak kalau ada petugas yang cuti atau sudah punya tugas di jam baru.</p>
          </ActionForm>
        </details>
      )}
    </section>
  );
}
