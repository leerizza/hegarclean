import { describe, expect, it } from "vitest";
import { gaInitSnippet } from "@/lib/analytics";

/** Runs the inline script; true when GA4 is switched off for this browser. */
function gaDisabled(search: string, store: Map<string, string> | null): boolean {
  const dataLayer: ArrayLike<unknown>[] = [];
  const window: Record<string, unknown> = { dataLayer };
  const localStorage = {
    getItem: (k: string) => {
      if (!store) throw new Error("storage blocked");
      return store.get(k) ?? null;
    },
    setItem: (k: string, v: string) => void store?.set(k, v),
    removeItem: (k: string) => void store?.delete(k),
  };
  new Function("window", "dataLayer", "location", "localStorage", gaInitSnippet("G-TEST"))(window, dataLayer, { search }, localStorage);
  expect(dataLayer.map((c) => Array.from(c)).find((c) => c[0] === "config")?.[1]).toBe("G-TEST");
  return window["ga-disable-G-TEST"] === true;
}

describe("internal traffic", () => {
  it("keeps GA4 on for ordinary visitors, also when storage is blocked", () => {
    expect(gaDisabled("?utm_source=google", new Map())).toBe(false);
    expect(gaDisabled("", null)).toBe(false);
  });

  it("turns GA4 off on this and later visits until it is undone", () => {
    const store = new Map<string, string>();
    expect(gaDisabled("?hc_internal=1", store)).toBe(true);
    expect(gaDisabled("", store)).toBe(true);
    expect(gaDisabled("?hc_internal=0", store)).toBe(false);
    expect(gaDisabled("", store)).toBe(false);
  });
});
