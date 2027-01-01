import { describe, expect, it } from "vitest";
import { redirects } from "@/config/redirects";
import { services } from "@/data/catalog";
import { publicServices } from "@/lib/catalog";
import { buildMetadata, faqSchema, jsonLdString, localBusinessSchema, pageTitle, serviceSchema } from "@/lib/seo";
import { sitemapEntries } from "@/lib/sitemap";
import { posts } from "@/data/posts";

describe("sitemap", () => {
  const paths = sitemapEntries().map((e) => e.path);

  it("lists every public service and no drafts", () => {
    for (const s of publicServices()) expect(paths).toContain(s.path);
    for (const s of services.filter((x) => x.status === "draft")) expect(paths).not.toContain(s.path);
  });

  it("includes the corporate pages", () => {
    expect(paths).toEqual(expect.arrayContaining(["/corporate-cleaning", "/request-quotation", "/langganan"]));
  });

  it("excludes thin placeholder pages and draft articles, and has no duplicates", () => {
    expect(paths).not.toContain("/paket-cleaning");
    for (const p of posts) {
      if (p.status === "published") expect(paths).toContain(`/blog/${p.slug}`);
      else expect(paths).not.toContain(`/blog/${p.slug}`);
    }
    expect(paths.includes("/blog")).toBe(posts.some((p) => p.status === "published"));
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("includes only verified area landing pages", () => {
    expect(paths.filter((p) => p.startsWith("/area-layanan/")).sort()).toEqual([
      "/area-layanan/bandung",
      "/area-layanan/cimahi",
      "/area-layanan/kabupaten-bandung",
      "/area-layanan/lembang",
      "/area-layanan/parongpong",
    ]);
  });
});

describe("metadata", () => {
  it("sets canonical, robots and Open Graph per page", () => {
    const m = buildMetadata({ title: "Daftar Harga", description: "desc", path: "/harga" });
    expect(m.alternates?.canonical).toBe("https://hegarclean.site/harga");
    expect(m.robots).toEqual({ index: true, follow: true });
    expect(m.title).toEqual({ absolute: "Daftar Harga | Hegar Clean" });
    expect(m.openGraph?.url).toBe("https://hegarclean.site/harga");
  });

  it("noindexes on request", () => {
    expect(buildMetadata({ title: "x", description: "y", path: "/x", noindex: true }).robots).toEqual({ index: false, follow: true });
  });

  it("does not exceed the title budget when adding the brand", () => {
    const long = "Jasa Cuci Sofa Panggilan Bandung — Mulai Rp95.000/Dudukan";
    expect(pageTitle(long)).toBe(long);
  });
});

describe("structured data", () => {
  it("does not emit unverified ratings or reviews", () => {
    const lb = localBusinessSchema();
    expect(lb["@type"]).toBe("LocalBusiness");
    expect(lb).not.toHaveProperty("aggregateRating");
    expect(lb).not.toHaveProperty("review");
  });

  it("emits Service offers from approved prices only", () => {
    const sofa = publicServices().find((s) => s.id === "cuci-sofa")!;
    const schema = serviceSchema(sofa);
    expect(schema.offers).toMatchObject({ "@type": "AggregateOffer", priceCurrency: "IDR", lowPrice: 95_000, highPrice: 450_000, offerCount: 7 });
  });

  it("builds FAQPage entities", () => {
    const s = faqSchema([{ q: "Q?", a: "A." }]);
    expect(s.mainEntity[0]).toEqual({ "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A." } });
  });

  it("escapes </script> in JSON-LD", () => {
    expect(jsonLdString({ a: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});

describe("redirects", () => {
  it("are well-formed and never loop", () => {
    const from = new Set(redirects.map((r) => r.from));
    for (const r of redirects) {
      expect(r.from).not.toBe(r.to);
      expect(from.has(r.to), `${r.to} is itself redirected`).toBe(false);
      expect(r.from.startsWith("/") && r.to.startsWith("/")).toBe(true);
    }
  });

  it("point at live pages", () => {
    const live = new Set(sitemapEntries().map((e) => e.path));
    for (const r of redirects) expect(live.has(r.to.split("#")[0]!), r.to).toBe(true);
  });

  it("sends /booking to the estimate calculator, and /harga stays the indexed page", () => {
    expect(redirects).toContainEqual({ from: "/booking", to: "/harga#estimasi" });
    const paths = sitemapEntries().map((e) => e.path);
    expect(paths).toContain("/harga");
    expect(paths).not.toContain("/booking");
  });
});
