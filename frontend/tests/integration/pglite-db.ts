import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import type { Db } from "@/server/db-types";

const MIGRATIONS = path.resolve(import.meta.dirname, "../../../supabase/migrations");

/** Fresh in-memory Postgres with every Supabase migration applied, wrapped in the app's Db interface. */
export async function createTestDb(): Promise<{ db: Db; pg: PGlite }> {
  const pg = new PGlite({ extensions: { btree_gist } });
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await pg.exec(readFileSync(path.join(MIGRATIONS, file), "utf8"));
  }
  const wrap = (conn: Pick<PGlite, "query">): Db => ({
    async query<T>(text: string, params: unknown[] = []) {
      return (await conn.query<T>(text, params as never[])).rows;
    },
    async transaction<R>(fn: (tx: Db) => Promise<R>) {
      return pg.transaction((tx) => fn(wrap(tx)));
    },
  });
  return { db: wrap(pg), pg };
}
