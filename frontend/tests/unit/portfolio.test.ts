import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { portfolio } from "@/data/testimonials";
import { getServiceById } from "@/lib/catalog";

describe("before/after portfolio", () => {
  it("links every pair to a real service and existing files with distinct alt text", () => {
    for (const p of portfolio) {
      expect(getServiceById(p.serviceId), p.title).toBeDefined();
      expect(p.before.alt).not.toBe(p.after.alt);
      for (const photo of [p.before, p.after]) expect(existsSync(path.join("public", photo.src)), photo.src).toBe(true);
    }
  });
});
