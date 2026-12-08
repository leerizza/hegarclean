/** Admin queries and stage changes for corporate quotation leads. */
import type { Db } from "../db-types";
import { writeAudit } from "./audit";
import { PAGE_SIZE, phoneSearchDigits, WorkflowError } from "./bookings";
import type { Staff } from "./staff";
import { can, leadReasonRequired, leadStageLabels, type LeadStage } from "./workflow";

export interface LeadFilters {
  stage?: LeadStage;
  q?: string;
  page?: number;
}

export interface LeadListRow {
  id: string;
  reference: string;
  stage: LeadStage;
  company_name: string;
  pic_name: string;
  phone_e164: string;
  business_category: string;
  property_location: string;
  requested_services: string[];
  created_at: string;
}

export async function listLeads(db: Db, f: LeadFilters): Promise<{ rows: LeadListRow[]; total: number; page: number }> {
  const where: string[] = [];
  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (f.stage) where.push(`stage = ${p(f.stage)}`);
  const q = f.q?.trim().slice(0, 80);
  if (q) {
    const digits = phoneSearchDigits(q);
    const like = p(`%${q.replace(/[%_\\]/g, "\\$&")}%`);
    where.push(
      `(reference ilike ${like} or company_name ilike ${like} or pic_name ilike ${like} or property_location ilike ${like}${digits ? ` or phone_e164 like ${p(`%${digits}%`)}` : ""})`,
    );
  }
  const whereSql = where.length ? `where ${where.join(" and ")}` : "";
  const [count] = await db.query<{ n: number }>(`select count(*)::int as n from leads ${whereSql}`, params);
  const page = Math.max(1, Math.floor(f.page ?? 1));
  const rows = await db.query<LeadListRow>(
    `select id, reference, stage, company_name, pic_name, phone_e164, business_category, property_location, requested_services, created_at
       from leads ${whereSql} order by created_at desc limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`,
    params,
  );
  return { rows, total: count?.n ?? 0, page };
}

export async function leadStageCounts(db: Db): Promise<Record<string, number>> {
  const rows = await db.query<{ stage: string; n: number }>(`select stage, count(*)::int as n from leads group by stage`);
  return Object.fromEntries(rows.map((r) => [r.stage, r.n]));
}

export interface LeadDetail {
  lead: LeadListRow & {
    email: string | null;
    estimated_quantity: string | null;
    frequency: string | null;
    preferred_schedule: string | null;
    notes: string | null;
    acquisition: Record<string, string> | null;
    updated_at: string;
  };
  history: { from_stage: LeadStage | null; to_stage: LeadStage; changed_by_name: string | null; reason: string | null; changed_at: string }[];
}

export async function getLeadDetail(db: Db, reference: string): Promise<LeadDetail | null> {
  const [lead] = await db.query<LeadDetail["lead"]>(`select * from leads where reference = $1`, [reference]);
  if (!lead) return null;
  const history = await db.query<LeadDetail["history"][number]>(
    `select h.from_stage, h.to_stage, s.name as changed_by_name, h.reason, h.changed_at
       from lead_stage_history h left join staff_members s on s.id::text = h.changed_by
      where h.lead_id = $1 order by h.changed_at, h.id`,
    [lead.id],
  );
  return { lead, history };
}

export async function changeLeadStage(
  db: Db,
  actor: Staff,
  input: { reference: string; to: LeadStage; reason?: string | null; expectedStage: LeadStage },
): Promise<void> {
  if (!can(actor.role, "update_leads")) throw new WorkflowError("Anda tidak punya akses mengubah leads");
  const reason = input.reason?.trim() || null;
  if (reason && reason.length > 1000) throw new WorkflowError("Catatan maksimal 1000 karakter");
  await db.transaction(async (tx) => {
    const [l] = await tx.query<{ id: string; stage: LeadStage }>(`select id, stage from leads where reference = $1 for update`, [input.reference]);
    if (!l) throw new WorkflowError("Lead tidak ditemukan");
    if (l.stage !== input.expectedStage) {
      throw new WorkflowError(`Tahap sudah diubah orang lain menjadi "${leadStageLabels[l.stage]}". Muat ulang halaman.`);
    }
    if (l.stage === input.to) throw new WorkflowError("Pilih tahap yang berbeda");
    if (leadReasonRequired(l.stage, input.to) && !reason) throw new WorkflowError("Alasan wajib diisi");
    await tx.query(`update leads set stage = $2 where id = $1`, [l.id, input.to]);
    await tx.query(`insert into lead_stage_history (lead_id, from_stage, to_stage, changed_by, reason) values ($1, $2, $3, $4, $5)`, [
      l.id,
      l.stage,
      input.to,
      actor.id,
      reason,
    ]);
    await writeAudit(tx, {
      actor: actor.id,
      action: "lead.stage",
      entity: "lead",
      entityId: input.reference,
      before: { stage: l.stage },
      after: { stage: input.to },
      reason,
    });
  });
}
