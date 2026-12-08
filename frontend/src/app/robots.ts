import type { MetadataRoute } from "next";
import { absoluteUrl, env } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  if (env.noindex) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: env.siteUrl,
  };
}
