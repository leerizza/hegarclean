import { describe, expect, it } from "vitest";
import { gaInitSnippet } from "@/lib/analytics";

/** Runs the inline script and returns the config object passed to GA4. */
function configFor(search: string, store: Map<string, string> | null): unknown {
  const window: { dataLayer?: ArrayLike<unknown>[] } = {};
  const dataLayer: ArrayLike<unknown>[] = [];
  window.dataLayer = dataLayer;
  const localStorage = {
    getItem: (k: string) => {
      if (!store) throw new Error("storage blocked");
      return store.get(k) ?? null;
    },
    setItem: (k: string, v: string) => void store?.set(k, v),
    removeItem: (k: string) => void store?.delete(k),
  };
  new Function("window", "dataLayer", "location", "localStorage", gaInitSnippet("G-TEST"))(window, dataLayer, { search }, localStorage);
  const call = dataLayer.map((c) => Array.from(c)).find((c) => c[0] === "config");
  expect(call?.[1]).toBe("G-TEST");
  return call?.[2];
}

const base = { allow_google_signals: false, allow_ad_personalization_signals: false };

describe("internal traffic marker", () => {
  it("leaves ordinary visitors untagged, also when storage is blocked", () => {
    expect(configFor("?utm_source=google", new Map())).toEqual(base);
    expect(configFor("", null)).toEqual(base);
  });

  it("tags the browser on this and later visits until it is turned off", () => {
    const store = new Map<string, string>();
    const tagged = { ...base, traffic_type: "internal" };
    expect(configFor("?hc_internal=1", store)).toEqual(tagged);
    expect(configFor("", store)).toEqual(tagged);
    expect(configFor("?hc_internal=0", store)).toEqual(base);
    expect(configFor("", store)).toEqual(base);
  });
});
