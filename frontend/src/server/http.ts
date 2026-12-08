import { createHash } from "node:crypto";

const MAX_BODY_BYTES = 16 * 1024;

/** Salted SHA-256 of the client IP, used only for rate limiting. Raw IPs are never stored. */
export function hashIp(ip: string | null, salt = process.env.IP_HASH_SALT ?? ""): string | null {
  if (!ip) return null;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim() || null;
  return headers.get("x-real-ip");
}

/** Reject cross-site form posts. Browsers always send Origin on fetch POST. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export type JsonBody = { ok: true; value: unknown } | { ok: false; status: number; error: string };

export async function readJson(req: Request): Promise<JsonBody> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    return { ok: false, status: 415, error: "Content-Type harus application/json" };
  }
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return { ok: false, status: 413, error: "Permintaan terlalu besar" };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: "JSON tidak valid" };
  }
}
