/**
 * Metadata and Schema.org builders. Only valid schema.org types/properties are
 * emitted, and nothing unverified (ratings, review counts, closing hours).
 */
import type { Metadata } from "next";
import { absoluteUrl, env } from "@/config/env";
import { verifiedAreas } from "@/config/areas";
import { site, verifiedClaims } from "@/config/site";
import { startingPrice, visiblePrices } from "@/lib/catalog";
import type { FaqItem, Service } from "@/lib/types";

const DEFAULT_OG = "/images/og-default.jpg";
const MAX_TITLE = 65;

export function pageTitle(title: string): string {
  if (title.includes(site.name)) return title;
  const withBrand = `${title} | ${site.name}`;
  return withBrand.length <= MAX_TITLE ? withBrand : title;
}

export function buildMetadata(opts: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  image?: string;
  type?: "website" | "article";
}): Metadata {
  const url = absoluteUrl(opts.path);
  const title = pageTitle(opts.title);
  const noindex = opts.noindex || env.noindex;
  return {
    title: { absolute: title },
    description: opts.description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: opts.type ?? "website",
      url,
      title,
      description: opts.description,
      siteName: site.name,
      locale: site.locale,
      images: [{ url: absoluteUrl(opts.image ?? DEFAULT_OG), width: 1200, height: 630, alt: site.name }],
    },
    twitter: { card: "summary_large_image", title, description: opts.description },
  };
}

/* -------------------------------------------------------------------------- */
/* JSON-LD                                                                     */
/* -------------------------------------------------------------------------- */

const ORG_ID = `${env.siteUrl}/#organization`;
const BUSINESS_ID = `${env.siteUrl}/#localbusiness`;

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: site.name,
    url: env.siteUrl,
    logo: absoluteUrl("/images/logo-192.webp"),
    email: site.email,
    telephone: site.phoneE164,
    sameAs: [site.instagram.url],
  };
}

export function localBusinessSchema() {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": BUSINESS_ID,
    name: site.name,
    description: site.description,
    url: env.siteUrl,
    image: absoluteUrl(DEFAULT_OG),
    logo: absoluteUrl("/images/logo-192.webp"),
    telephone: site.phoneE164,
    email: site.email,
    priceRange: "Rp",
    currenciesAccepted: "IDR",
    parentOrganization: { "@id": ORG_ID },
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.streetAddress,
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.geo.latitude, longitude: site.geo.longitude },
    areaServed: verifiedAreas().map((a) => ({ "@type": "Place", name: a.name })),
    sameAs: [site.instagram.url],
  };
  // Only emitted once the owner has verified the figures (see verifiedClaims).
  if (verifiedClaims.googleRating !== null && verifiedClaims.googleReviewCount !== null) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: verifiedClaims.googleRating,
      reviewCount: verifiedClaims.googleReviewCount,
    };
  }
  return schema;
}

export function serviceSchema(service: Service) {
  const prices = visiblePrices(service, { preview: false }).filter((p) => !p.addOnOf);
  const low = startingPrice(service, { preview: false });
  const high = prices.length ? Math.max(...prices.map((p) => p.amount)) : null;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.name,
    description: service.summary,
    url: absoluteUrl(service.path),
    provider: { "@id": BUSINESS_ID },
    areaServed: verifiedAreas().map((a) => ({ "@type": "Place", name: a.name })),
    ...(low !== null && high !== null
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "IDR",
            lowPrice: low,
            highPrice: high,
            offerCount: prices.length,
            url: absoluteUrl(service.path),
          },
        }
      : {}),
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqSchema(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/** Serialise JSON-LD safely for a <script> tag (prevents "</script>" injection). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
