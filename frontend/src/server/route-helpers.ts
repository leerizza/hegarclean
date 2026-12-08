import "server-only";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import type { HandlerContext, HandlerResult } from "./handlers";
import { clientIp, hashIp, isSameOrigin, readJson } from "./http";

const noStore = { "Cache-Control": "no-store" };

export async function runPublicPost(
  req: Request,
  handler: (payload: unknown, ctx: HandlerContext) => Promise<HandlerResult>,
): Promise<NextResponse> {
  if (!isSameOrigin(req.headers)) {
    return NextResponse.json({ error: "Origin tidak diizinkan" }, { status: 403, headers: noStore });
  }
  const body = await readJson(req);
  if (!body.ok) return NextResponse.json({ error: body.error }, { status: body.status, headers: noStore });
  const result = await handler(body.value, {
    db: getDb(),
    ipHash: hashIp(clientIp(req.headers)),
    // Log without request data: no personal information in logs.
    logError: (err) => console.error("[api] submission failed:", (err as Error)?.message ?? err),
  });
  return NextResponse.json(result.body, { status: result.status, headers: noStore });
}
