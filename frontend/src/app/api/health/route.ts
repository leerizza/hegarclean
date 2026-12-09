import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { checkHealth, publicHealth } from "@/server/health";

export const dynamic = "force-dynamic";

/**
 * Public liveness check: {"status":"ok"} (200) or {"status":"unavailable"} (503), nothing more.
 * The detailed report (activation step, hint, safe error text) goes to the server log only.
 */
export async function GET() {
  let db = null;
  try {
    db = getDb();
  } catch {
    // Malformed DATABASE_URL: checkHealth explains it.
  }
  const report = await checkHealth(process.env.DATABASE_URL, db);
  const { status, body } = publicHealth(report);
  if (status !== 200) console.error(`[health] ${JSON.stringify(report)}`);
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
