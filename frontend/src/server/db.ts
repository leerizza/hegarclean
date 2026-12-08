import "server-only";
import postgres from "postgres";
import type { Db } from "./db-types";

/**
 * Supabase Postgres via DATABASE_URL (server-only, never NEXT_PUBLIC_).
 * Use the Supabase *transaction pooler* URL (port 6543) on Vercel; prepared
 * statements are disabled because the pooler does not support them.
 */
let cached: Db | null | undefined;

function adapt(sql: postgres.Sql | postgres.TransactionSql): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.unsafe(text, params as postgres.ParameterOrJSON<never>[])) as unknown as T[];
    },
    async transaction<R>(fn: (tx: Db) => Promise<R>) {
      if (!("begin" in sql)) return fn(adapt(sql));
      return (await (sql as postgres.Sql).begin((tx) => fn(adapt(tx)))) as R;
    },
  };
}

export function getDb(): Db | null {
  if (cached !== undefined) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) {
    cached = null;
    return cached;
  }
  cached = adapt(
    postgres(url, {
      prepare: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
    }),
  );
  return cached;
}
