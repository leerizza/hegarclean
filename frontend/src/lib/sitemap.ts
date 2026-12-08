import { areaLandingPages } from "@/config/areas";
import { publishedPosts } from "@/data/posts";
import { publicServices, visibleBundles, visibleSubscriptions } from "@/lib/catalog";

export interface SitemapEntry {
  path: string;
  priority: number;
  changeFrequency: "weekly" | "monthly" | "yearly";
}

/**
 * Indexable public URLs only. Drafts, previews and thin placeholder pages are
 * excluded regardless of NEXT_PUBLIC_PREVIEW_DRAFTS.
 */
export function sitemapEntries(): SitemapEntry[] {
  const entries: SitemapEntry[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/jasa-cleaning", priority: 0.9, changeFrequency: "weekly" },
    { path: "/harga", priority: 0.9, changeFrequency: "weekly" },
    { path: "/area-layanan", priority: 0.7, changeFrequency: "monthly" },
    { path: "/corporate-cleaning", priority: 0.8, changeFrequency: "monthly" },
    { path: "/request-quotation", priority: 0.5, changeFrequency: "yearly" },
    ...publicServices().map((s) => ({ path: s.path, priority: 0.8, changeFrequency: "monthly" as const })),
    ...areaLandingPages().map((a) => ({ path: `/area-layanan/${a.slug}`, priority: 0.6, changeFrequency: "monthly" as const })),
    { path: "/kebijakan-privasi", priority: 0.2, changeFrequency: "yearly" },
    { path: "/syarat-ketentuan", priority: 0.2, changeFrequency: "yearly" },
  ];
  if (publishedPosts().length) {
    entries.push({ path: "/blog", priority: 0.6, changeFrequency: "weekly" });
    for (const p of publishedPosts()) entries.push({ path: `/blog/${p.slug}`, priority: 0.6, changeFrequency: "monthly" });
  }
  if (visibleBundles({ preview: false }).length) entries.push({ path: "/paket-cleaning", priority: 0.7, changeFrequency: "monthly" });
  if (visibleSubscriptions({ preview: false }).length) entries.push({ path: "/langganan", priority: 0.7, changeFrequency: "monthly" });
  return entries;
}
