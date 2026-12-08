import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/env";
import { sitemapEntries } from "@/lib/sitemap";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return sitemapEntries().map((e) => ({
    url: absoluteUrl(e.path),
    lastModified,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}
