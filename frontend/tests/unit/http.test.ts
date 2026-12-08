import { describe, expect, it } from "vitest";
import { clientIp, hashIp, isSameOrigin, readJson } from "@/server/http";

describe("http helpers", () => {
  it("hashes IPs with a salt and never returns the raw IP", () => {
    const h = hashIp("203.0.113.9", "salt")!;
    expect(h).toHaveLength(32);
    expect(h).not.toContain("203");
    expect(hashIp("203.0.113.9", "other")).not.toBe(h);
    expect(hashIp(null)).toBeNull();
  });

  it("reads the first forwarded IP", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.1" }))).toBe("198.51.100.1");
  });

  it("accepts only same-origin posts", () => {
    expect(isSameOrigin(new Headers({ origin: "https://hegarclean.id", host: "hegarclean.id" }))).toBe(true);
    expect(isSameOrigin(new Headers({ origin: "https://evil.example", host: "hegarclean.id" }))).toBe(false);
    expect(isSameOrigin(new Headers({ host: "hegarclean.id" }))).toBe(false);
  });

  it("requires JSON and bounds the body size", async () => {
    const post = (body: string, type = "application/json") =>
      new Request("http://x/api", { method: "POST", body, headers: { "content-type": type } });
    expect(await readJson(post('{"a":1}'))).toEqual({ ok: true, value: { a: 1 } });
    expect(await readJson(post("a=1", "application/x-www-form-urlencoded"))).toMatchObject({ ok: false, status: 415 });
    expect(await readJson(post("{"))).toMatchObject({ ok: false, status: 400 });
    expect(await readJson(post(JSON.stringify({ a: "x".repeat(20_000) })))).toMatchObject({ ok: false, status: 413 });
  });
});
