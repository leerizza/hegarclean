import type { MetadataRoute } from "next";
import { absoluteUrl, env } from "@/config/env";

/**
 * AI model-training crawlers, blocked by the owner's decision (2026-12-08).
 * Each is a separate opt-out from the vendor's search crawler, so blocking
 * them does not remove the site from Google Search / AI Overviews / AI Mode
 * (Googlebot), Bing and Copilot (Bingbot), ChatGPT search (OAI-SearchBot),
 * Perplexity (PerplexityBot) or Claude search (Claude-SearchBot), which all
 * fall under the "*" group. See docs/geo-strategy.md.
 */
export const TRAINING_CRAWLERS = [
  "GPTBot", // OpenAI model training
  "ClaudeBot", // Anthropic model training
  "Google-Extended", // Gemini training and grounding outside Google Search
  "Applebot-Extended", // Apple Intelligence training
  "CCBot", // Common Crawl, a widely used training corpus
  "meta-externalagent", // Meta AI training
  "Bytespider", // ByteDance model training
];

export default function robots(): MetadataRoute.Robots {
  if (env.noindex) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [
      { userAgent: TRAINING_CRAWLERS, disallow: "/" },
      // Robots.txt is not access control: /admin and /api are protected by auth and validation.
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
