import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("admin proxy", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://uji-sintetis.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_uji");
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("no network expected without a session"))));
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends signed-out visitors to the login page, uncached, without calling the Auth server", async () => {
    const { proxy } = await import("@/proxy");
    const res = await proxy(new NextRequest("https://hegarclean.site/admin/bookings?status=x"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/admin/login");
    expect(res.headers.get("location")).not.toContain("status=");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("lets the login page itself through", async () => {
    const { proxy } = await import("@/proxy");
    const res = await proxy(new NextRequest("https://hegarclean.site/admin/login"));
    expect(res.headers.get("location")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
