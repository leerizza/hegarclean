/** Public runtime configuration. Only NEXT_PUBLIC_* values are read here. */
const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://hegarclean.site";

export const env = {
  siteUrl: rawUrl.replace(/\/+$/, ""),
  /**
   * GA4 Measurement ID (public: it is printed in the page HTML). Defaults to the
   * owner's property only on Vercel production, so previews and local builds
   * never send data to it.
   */
  gaId: process.env.NEXT_PUBLIC_GA_ID || (process.env.VERCEL_ENV === "production" ? "G-B5RZX24WWY" : ""),
  gscVerification: process.env.NEXT_PUBLIC_GSC_VERIFICATION || "",
  /** Bing Webmaster Tools meta-tag token (content of msvalidate.01). */
  bingVerification: process.env.NEXT_PUBLIC_BING_VERIFICATION || "",
  /** Force noindex on every page (staging / preview). Vercel previews are noindexed automatically. */
  noindex: process.env.NEXT_PUBLIC_NOINDEX === "true" || process.env.VERCEL_ENV === "preview",
  /**
   * Render draft services/packages and proposed prices for owner review.
   * Never enable on production: pages rendered this way are always noindex.
   */
  previewDrafts: process.env.NEXT_PUBLIC_PREVIEW_DRAFTS === "true",
};

export function absoluteUrl(path = "/"): string {
  return `${env.siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
