import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { checkHealth } from "@/server/health";

export const dynamic = "force-dynamic";

export async function GET() {
  let db = null;
  try {
    db = getDb();
  } catch {
    // Malformed DATABASE_URL: checkHealth explains it.
  }
  const report = await checkHealth(process.env.DATABASE_URL, db);
  return NextResponse.json(report, {
    status: report.database === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
