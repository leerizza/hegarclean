import { describe, expect, it } from "vitest";
import { createTimer } from "@/server/timing";

describe("createTimer", () => {
  it("adds up repeated steps, logs one line, and records failed steps too", async () => {
    let clock = 0;
    const lines: string[] = [];
    const t = createTimer("signin", () => clock, (l) => lines.push(l));
    await t.step("auth", async () => void (clock += 120));
    await t.step("staff", async () => void (clock += 5));
    await t.step("staff", async () => void (clock += 7));
    await expect(t.step("record", async () => ((clock += 3), Promise.reject(new Error("x"))))).rejects.toThrow("x");
    expect(t.done("ok")).toEqual({ flow: "signin", outcome: "ok", auth_ms: 120, staff_ms: 12, record_ms: 3, total_ms: 135 });
    t.done("again");
    expect(lines).toEqual(['[timing] {"flow":"signin","outcome":"ok","auth_ms":120,"staff_ms":12,"record_ms":3,"total_ms":135}']);
  });
});
