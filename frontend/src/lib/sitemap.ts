import { areaLandingPages } from "@/config/areas";
import { publishedPosts } from "@/data/posts";
import { publicServices, visibleBundles, visibleSubscriptions } from "@/lib/catalog";

export interface SitemapEntry {
  path: string;
  /** Date the page's content last changed meaningfully (YYYY-MM-DD). */
  lastModified: string;
  priority: number;
  changeFrequency: "weekly" | "monthly" | "yearly";
}

/**
 * Last meaningful content change for pages without their own date. Bump it
 * (or give the entry its own date) only when the visible content changes,
 * never on every deploy: search engines learn to ignore lastmod values that
 * change without a content change. 2026-12-08 = copy refresh (PR #6).
 */
export const CONTENT_UPDATED = "2026-12-08";

/**
 * Indexable public URLs only. Drafts, previews and thin placeholder pages are
 * excluded regardless of NEXT_PUBLIC_PREVIEW_DRAFTS.
 */
export function sitemapEntries(): SitemapEntry[] {
  const entries: (Omit<SitemapEntry, "lastModified"> & { lastModified?: string })[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/jasa-cleaning", priority: 0.9, changeFrequency: "weekly" },
    { path: "/harga", priority: 0.9, changeFrequency: "weekly" },
    { path: "/area-layanan", priority: 0.7, changeFrequency: "monthly" },
    { path: "/corporate-cleaning", priority: 0.8, changeFrequency: "monthly" },
    { path: "/request-quotation", priority: 0.5, changeFrequency: "yearly" },
    ...publicServices().map((s) => ({ path: s.path, priority: 0.8, changeFrequency: "monthly" as const })),
    ...areaLandingPages().map((a) => ({ path: `/area-layanan/${a.slug}`, priority: 0.6, changeFrequency: "monthly" as const })),
    { path: "/tentang-kami", priority: 0.6, changeFrequency: "monthly" },
    { path: "/kebijakan-privasi", priority: 0.2, changeFrequency: "yearly" },
    { path: "/syarat-ketentuan", priority: 0.2, changeFrequency: "yearly" },
  ];
  const posts: SitemapEntry[] = publishedPosts().map((p) => ({
    path: `/blog/${p.slug}`,
    lastModified: p.updatedAt,
    priority: 0.6,
    changeFrequency: "monthly",
  }));
  if (posts.length) {
    const newest = posts.map((p) => p.lastModified).sort().at(-1)!;
    entries.push({ path: "/blog", priority: 0.6, changeFrequency: "weekly", lastModified: newest });
  }
  if (visibleBundles({ preview: false }).length) entries.push({ path: "/paket-cleaning", priority: 0.7, changeFrequency: "monthly" });
  if (visibleSubscriptions({ preview: false }).length) entries.push({ path: "/langganan", priority: 0.7, changeFrequency: "monthly" });
  return [...entries.map((e) => ({ lastModified: CONTENT_UPDATED, ...e })), ...posts];
}
