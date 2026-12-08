/**
 * Minimal database interface so business logic can run against Supabase
 * Postgres in production (postgres.js) and PGlite in tests.
 * Parameters are positional ($1, $2…). Pass JSON as a string and cast with ::jsonb.
 */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  transaction<R>(fn: (tx: Db) => Promise<R>): Promise<R>;
}

export function isUniqueViolation(err: unknown, constraint?: string): boolean {
  const e = err as { code?: string; constraint?: string; constraint_name?: string; message?: string };
  if (e?.code !== "23505") return false;
  if (!constraint) return true;
  return e.constraint === constraint || e.constraint_name === constraint || (e.message ?? "").includes(constraint);
}
