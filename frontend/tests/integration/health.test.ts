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

describe("GET /api/health (public)", () => {
  const LEAKS = ["pooler", "supabase", "6543", "ipHashSalt", "connection", "bookings", "28P01", "password", "hint", "database"];

  it("returns only a bare status, and the details go to the server log", async () => {
    const { GET } = await import("@/app/api/health/route");
    const saved = process.env.DATABASE_URL;
    const logged: string[] = [];
    const original = console.error;
    console.error = (...a: unknown[]) => void logged.push(a.join(" "));
    try {
      delete process.env.DATABASE_URL;
      const res = await GET();
      expect(res.status).toBe(503);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(res.headers.get("x-robots-tag")).toBe("noindex");
      const text = await res.text();
      expect(JSON.parse(text)).toEqual({ status: "unavailable" });
      for (const word of LEAKS) expect(text).not.toContain(word);
      expect(logged.join("\n")).toContain('"database":"not_configured"');
    } finally {
      console.error = original;
      if (saved === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = saved;
    }
  });

  it("maps every internal report to ok/unavailable without details", async () => {
    const { publicHealth } = await import("@/server/health");
    const { db } = await createTestDb();
    const ok = await checkHealth(POOLER, db, "s");
    expect(publicHealth(ok)).toEqual({ status: 200, body: { status: "ok" } });
    const failing: Db = { query: async () => Promise.reject(Object.assign(new Error(`boom ${POOLER}`), { code: "28P01" })), transaction: async (fn) => fn(failing) };
    for (const report of [await checkHealth(undefined, null, ""), await checkHealth("nope", null, "s"), await checkHealth(POOLER, failing, "s")]) {
      const pub = publicHealth(report);
      expect(pub).toEqual({ status: 503, body: { status: "unavailable" } });
      for (const word of LEAKS) expect(JSON.stringify(pub.body)).not.toContain(word);
    }
  });
});
