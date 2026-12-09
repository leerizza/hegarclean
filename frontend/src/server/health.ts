/**
 * Storage diagnostics behind GET /api/health. The detailed report says which
 * activation step is missing without secrets (never the password, never row
 * data); it is written to the server log only. The public response is
 * publicHealth(): a bare status.
 */
import type { Db } from "./db-types";

export const REQUIRED_TABLES = [
  "audit_logs",
  "booking_items",
  "booking_status_history",
  "bookings",
  "customers",
  "leads",
] as const;

export type DatabaseStatus = "not_configured" | "invalid_url" | "connect_failed" | "schema_missing" | "ok";

export interface HealthReport {
  database: DatabaseStatus;
  hint?: string;
  error?: string;
  missingTables?: string[];
  connection?: { host: string; port: string; pooler: boolean };
  ipHashSalt: "set" | "missing";
}

/** Host/port only, and warnings for the usual Supabase connection-string mistakes. */
export function inspectUrl(url: string): { ok: true; host: string; port: string; pooler: boolean; hint?: string } | { ok: false; hint: string } {
  if (/\[YOUR-PASSWORD\]|<password>/i.test(url)) {
    return { ok: false, hint: "DATABASE_URL masih berisi placeholder [YOUR-PASSWORD]; ganti dengan password database." };
  }
  const encodingHint =
    "DATABASE_URL tidak bisa dibaca dengan benar. Jika password berisi karakter seperti @ # / ? %, encode dulu (mis. @ → %40, # → %23) atau reset password tanpa simbol.";
  // Credentials = everything between "://" and the last "@". Raw @ # ? / there make the host parse wrong.
  const creds = url.match(/^[a-z]+:\/\/(.*)@[^@]*$/i)?.[1];
  if (creds && /[@#?/]/.test(creds)) return { ok: false, hint: encodingHint };
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, hint: encodingHint };
  }
  if (!/^postgres(ql)?:$/.test(parsed.protocol)) return { ok: false, hint: "DATABASE_URL harus diawali postgresql://" };
  const host = parsed.hostname;
  const port = parsed.port || "5432";
  const pooler = host.endsWith(".pooler.supabase.com");
  let hint: string | undefined;
  if (/^db\.[a-z0-9]+\.supabase\.co$/.test(host)) {
    hint = "Ini koneksi Direct (db.<ref>.supabase.co, IPv6). Vercel butuh Transaction pooler: host *.pooler.supabase.com port 6543.";
  } else if (pooler && port !== "6543") {
    hint = "Pakai Transaction pooler (port 6543), bukan Session pooler (5432).";
  }
  return { ok: true, host, port, pooler, hint };
}

/** Postgres error text without anything that could hold a secret. */
function safeMessage(err: unknown): string {
  const e = err as { code?: string; message?: string };
  const msg = (e?.message ?? String(err)).replace(/postgres(ql)?:\/\/\S+/gi, "[url]").slice(0, 200);
  return e?.code ? `${e.code}: ${msg}` : msg;
}

export async function checkHealth(url: string | undefined, db: Db | null, salt = process.env.IP_HASH_SALT): Promise<HealthReport> {
  const ipHashSalt = salt ? "set" : "missing";
  if (!url) {
    return {
      database: "not_configured",
      hint: "DATABASE_URL belum ada di environment deployment ini. Tambahkan di Vercel (Production + Preview), lalu Redeploy.",
      ipHashSalt,
    };
  }
  const info = inspectUrl(url);
  if (!info.ok) return { database: "invalid_url", hint: info.hint, ipHashSalt };
  const connection = { host: info.host, port: info.port, pooler: info.pooler };
  if (!db) return { database: "connect_failed", error: "database client could not be created", hint: info.hint, connection, ipHashSalt };

  let present: string[];
  try {
    const rows = await db.query<{ table_name: string }>(
      `select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1)`,
      [REQUIRED_TABLES as unknown as string[]],
    );
    present = rows.map((r) => r.table_name);
  } catch (err) {
    return { database: "connect_failed", error: safeMessage(err), hint: info.hint, connection, ipHashSalt };
  }
  const missingTables = REQUIRED_TABLES.filter((t) => !present.includes(t));
  if (missingTables.length) {
    return {
      database: "schema_missing",
      missingTables,
      hint: "Koneksi berhasil, tapi migrasi belum dijalankan. Jalankan supabase/migrations/20261208120000_phase2_bookings_leads.sql di Supabase SQL Editor.",
      connection,
      ipHashSalt,
    };
  }
  return { database: "ok", hint: info.hint, connection, ipHashSalt };
}

/** What the public endpoint returns: no host, port, salt, table names or error text. */
export function publicHealth(report: HealthReport): { status: 200 | 503; body: { status: "ok" | "unavailable" } } {
  return report.database === "ok" ? { status: 200, body: { status: "ok" } } : { status: 503, body: { status: "unavailable" } };
}
