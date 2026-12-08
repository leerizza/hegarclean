import { describe, expect, it } from "vitest";
import robots, { TRAINING_CRAWLERS } from "@/app/robots";
import { GET as llmsTxt } from "@/app/llms.txt/route";
import { aiSourceFrom } from "@/lib/analytics";
import { publicServices } from "@/lib/catalog";
import { BUSINESS_ID, localBusinessSchema, offerCatalogSchema, serviceSchema, siteGraph } from "@/lib/seo";
import { CONTENT_UPDATED, sitemapEntries } from "@/lib/sitemap";

describe("robots.txt", () => {
  const rules = robots().rules as { userAgent: string | string[]; allow?: string | string[]; disallow?: string | string[] }[];

  it("blocks model-training crawlers only", () => {
    const training = rules.find((r) => Array.isArray(r.userAgent))!;
    expect(training.disallow).toBe("/");
    expect(training.userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"]));
    for (const searchBot of ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "ChatGPT-User"]) {
      expect(TRAINING_CRAWLERS).not.toContain(searchBot);
    }
  });

  it("lets every other crawler reach public pages but not admin or the API", () => {
    const all = rules.find((r) => r.userAgent === "*")!;
    expect(all.allow).toBe("/");
    expect(all.disallow).toEqual(["/admin", "/api"]);
  });
});

describe("sitemap lastmod", () => {
  it("uses content dates, not the build time", () => {
    for (const e of sitemapEntries()) expect(e.lastModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(sitemapEntries().find((e) => e.path === "/")?.lastModified).toBe(CONTENT_UPDATED);
  });

  it("lists the business profile page", () => {
    expect(sitemapEntries().map((e) => e.path)).toContain("/tentang-kami");
  });
});

describe("business entity", () => {
  it("is a service-area business: no street address, postcode or coordinates", () => {
    const lb = localBusinessSchema();
    expect(lb["@id"]).toBe(BUSINESS_ID);
    expect(lb.address).not.toHaveProperty("streetAddress");
    expect(lb.address).not.toHaveProperty("postalCode");
    expect(lb).not.toHaveProperty("geo");
  });

  it("states the confirmed opening hours", () => {
    expect(localBusinessSchema().openingHoursSpecification).toMatchObject({ opens: "08:00", closes: "17:00" });
    expect((localBusinessSchema().openingHoursSpecification as { dayOfWeek: string[] }).dayOfWeek).toHaveLength(7);
  });

  it("links website, services and offers to the one business @id", () => {
    const graph = siteGraph()["@graph"];
    expect(graph.map((n) => n["@type"])).toEqual(["WebSite", "LocalBusiness"]);
    expect(graph[0]).toMatchObject({ publisher: { "@id": BUSINESS_ID } });
    const sofa = publicServices().find((s) => s.id === "cuci-sofa")!;
    expect(serviceSchema(sofa)).toMatchObject({ provider: { "@id": BUSINESS_ID } });
    const catalog = offerCatalogSchema(publicServices());
    expect(catalog["@id"]).toBe(BUSINESS_ID);
    expect(catalog.hasOfferCatalog.itemListElement.length).toBeGreaterThan(0);
    expect(catalog.hasOfferCatalog.itemListElement[0]).toMatchObject({ priceCurrency: "IDR" });
  });
});

describe("llms.txt", () => {
  it("lists public pages and no street address", async () => {
    const text = await llmsTxt().text();
    expect(text.startsWith("# Hegar Clean\n")).toBe(true);
    expect(text).toContain("/harga");
    expect(text).toContain("/cuci-sofa");
    expect(text).not.toMatch(/Mekarwangi|RT\.02|40559/);
    expect(text).not.toContain("/admin");
  });
});

describe("AI referral attribution", () => {
  it("recognises AI assistants by referrer or utm_source", () => {
    expect(aiSourceFrom("https://chatgpt.com/")).toBe("chatgpt");
    expect(aiSourceFrom("https://www.perplexity.ai/search?q=x")).toBe("perplexity");
    expect(aiSourceFrom("https://gemini.google.com/app")).toBe("gemini");
    expect(aiSourceFrom("https://copilot.microsoft.com/")).toBe("copilot");
    expect(aiSourceFrom("", "chatgpt.com")).toBe("chatgpt");
  });

  it("ignores ordinary search and social referrers", () => {
    expect(aiSourceFrom("https://www.google.com/")).toBeNull();
    expect(aiSourceFrom("https://www.instagram.com/")).toBeNull();
    expect(aiSourceFrom("not a url")).toBeNull();
    expect(aiSourceFrom("https://evilchatgpt.com/")).toBeNull();
  });
});
