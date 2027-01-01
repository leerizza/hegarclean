import { describe, expect, it } from "vitest";
import { INTERNAL_TRAFFIC_SNIPPET } from "@/lib/analytics";

function run(search: string, store: Map<string, string>): unknown[][] {
  const calls: unknown[][] = [];
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  new Function("location", "localStorage", "gtag", INTERNAL_TRAFFIC_SNIPPET)({ search }, localStorage, (...a: unknown[]) => calls.push(a));
  return calls;
}

describe("internal traffic marker", () => {
  it("leaves ordinary visitors untagged", () => {
    expect(run("?utm_source=google", new Map())).toEqual([]);
  });

  it("tags the browser on this and later visits until it is turned off", () => {
    const store = new Map<string, string>();
    const tagged = [["set", { traffic_type: "internal" }]];
    expect(run("?hc_internal=1", store)).toEqual(tagged);
    expect(run("", store)).toEqual(tagged);
    expect(run("?hc_internal=0", store)).toEqual([]);
    expect(run("", store)).toEqual([]);
  });
});
