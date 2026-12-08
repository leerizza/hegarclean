import type { Db } from "../db-types";

export interface AuditEntry {
  /** staff_members.id */
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
}

/** Append-only audit trail for every admin change. Never stores passwords or tokens. */
export async function writeAudit(tx: Db, e: AuditEntry): Promise<void> {
  await tx.query(
    `insert into audit_logs (actor, action, entity, entity_id, before, after, reason)
     values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)`,
    [e.actor, e.action, e.entity, e.entityId, JSON.stringify(e.before ?? null), JSON.stringify(e.after ?? null), e.reason ?? null],
  );
}
