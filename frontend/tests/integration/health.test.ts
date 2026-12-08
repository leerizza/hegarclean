import { describe, expect, it } from "vitest";
import type { Db } from "@/server/db-types";
import { checkHealth, inspectUrl } from "@/server/health";
import { createTestDb } from "./pglite-db";

const POOLER = "postgresql://postgres.sgyvywejeppdfkrwgacw:secret@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres";

describe("inspectUrl", () => {
  it("accepts the transaction pooler", () => {
    expect(inspectUrl(POOLER)).toMatchObject({ ok: true, pooler: true, port: "6543", hint: undefined });
  });
  it("warns about the direct IPv6 host and the session pooler", () => {
    expect(inspectUrl("postgresql://postgres:x@db.sgyvywejeppdfkrwgacw.supabase.co:5432/postgres")).toMatchObject({
      ok: true,
      hint: expect.stringContaining("Transaction pooler"),
    });
    expect(inspectUrl(POOLER.replace(":6543", ":5432"))).toMatchObject({ ok: true, hint: expect.stringContaining("6543") });
  });
  it("rejects placeholders and unparsable passwords", () => {
    expect(inspectUrl(POOLER.replace("secret", "[YOUR-PASSWORD]"))).toMatchObject({ ok: false });
    expect(inspectUrl("postgresql://postgres:p@ss#word@host:6543/postgres")).toMatchObject({ ok: false });
  });
});

describe("checkHealth", () => {
  it("reports a missing DATABASE_URL", async () => {
    expect(await checkHealth(undefined, null, "")).toMatchObject({ database: "not_configured", ipHashSalt: "missing" });
  });

  it("reports connection errors without leaking the URL", async () => {
    const broken: Db = {
      query: async () => {
        throw Object.assign(new Error(`password authentication failed (${POOLER})`), { code: "28P01" });
      },
      transaction: async (fn) => fn(broken),
    };
    const r = await checkHealth(POOLER, broken, "s");
    expect(r.database).toBe("connect_failed");
    expect(r.error).toContain("28P01");
    expect(JSON.stringify(r)).not.toContain("secret");
  });

  it("reports missing tables, then ok after the migration", async () => {
    const empty: Db = { query: async () => [] as never[], transaction: async (fn) => fn(empty) };
    expect(await checkHealth(POOLER, empty, "s")).toMatchObject({ database: "schema_missing", missingTables: expect.arrayContaining(["bookings", "leads"]) });

    const { db } = await createTestDb();
    expect(await checkHealth(POOLER, db, "s")).toMatchObject({ database: "ok", ipHashSalt: "set" });
  });
});
