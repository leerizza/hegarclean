/**
 * Metadata and Schema.org builders. Only valid schema.org types/properties are
 * emitted, and nothing unverified (ratings, review counts, closing hours).
 */
import type { Metadata } from "next";
import { absoluteUrl, env } from "@/config/env";
import { verifiedAreas } from "@/config/areas";
import { site, verifiedClaims } from "@/config/site";
import { startingPrice, visiblePrices } from "@/lib/catalog";
import type { FaqItem, PriceItem, Service } from "@/lib/types";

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

/** One business entity, referenced by @id from every page. */
export const BUSINESS_ID = `${env.siteUrl}/#business`;
export const WEBSITE_ID = `${env.siteUrl}/#website`;
const LOGO_ID = `${env.siteUrl}/#logo`;

function areaServed() {
  return verifiedAreas().map((a) => ({ "@type": "AdministrativeArea", name: a.name }));
}

/**
 * Hegar Clean as a service-area LocalBusiness (LocalBusiness is also an
 * Organization). No street address or coordinates: the team works at the
 * customer's place and the owner chose not to publish the base address.
 * Ratings and reviews are never emitted unless verifiedClaims holds a sourced figure.
 */
export function localBusinessSchema() {
  const schema: Record<string, unknown> = {
    "@type": "LocalBusiness",
    "@id": BUSINESS_ID,
    name: site.name,
    alternateName: "HegarClean",
    description: site.description,
    url: env.siteUrl,
    logo: { "@type": "ImageObject", "@id": LOGO_ID, url: absoluteUrl("/images/logo-192.webp"), width: 192, height: 192 },
    image: absoluteUrl(DEFAULT_OG),
    telephone: site.phoneE164,
    email: site.email,
    currenciesAccepted: "IDR",
    address: {
      "@type": "PostalAddress",
      addressLocality: site.address.locality,
      addressRegion: site.address.region,
      addressCountry: site.address.country,
    },
    areaServed: areaServed(),
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: site.openingHours.days.map((d) => `https://schema.org/${DAY_NAMES[d]}`),
      opens: site.openingHours.opens,
      closes: site.openingHours.closes,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: site.phoneE164,
      availableLanguage: "id",
      areaServed: "ID",
    },
    sameAs: [site.instagram.url, site.googleMapsUrl],
  };
  if (verifiedClaims.googleRating !== null && verifiedClaims.googleReviewCount !== null) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: verifiedClaims.googleRating,
      reviewCount: verifiedClaims.googleReviewCount,
    };
  }
  return schema;
}

const DAY_NAMES: Record<string, string> = {
  Mo: "Monday",
  Tu: "Tuesday",
  We: "Wednesday",
  Th: "Thursday",
  Fr: "Friday",
  Sa: "Saturday",
  Su: "Sunday",
};

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: env.siteUrl,
    name: site.name,
    inLanguage: "id-ID",
    publisher: { "@id": BUSINESS_ID },
  };
}

/** Site-wide graph: the website and the business behind it. Rendered on every public page. */
export function siteGraph() {
  return { "@context": "https://schema.org", "@graph": [websiteSchema(), localBusinessSchema()] };
}

/**
 * The services the business offers, each with its lowest approved price.
 * Merges into the business node by @id. Used on pages that list every
 * service with prices (home, /harga), so the markup matches visible content.
 */
export function offerCatalogSchema(services: Service[]) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": BUSINESS_ID,
    name: site.name,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Layanan dan harga Hegar Clean",
      itemListElement: services.flatMap((s) => {
        const low = startingPrice(s, { preview: false });
        if (low === null) return [];
        return [
          {
            "@type": "Offer",
            url: absoluteUrl(s.path),
            priceCurrency: "IDR",
            priceSpecification: s.prices.some((p) => p.dimensions && p.approval === "approved")
              ? { "@type": "UnitPriceSpecification", minPrice: low, priceCurrency: "IDR", unitCode: "MTK", unitText: "m²" }
              : { "@type": "PriceSpecification", minPrice: low, priceCurrency: "IDR" },
            itemOffered: { "@type": "Service", "@id": `${absoluteUrl(s.path)}#service`, name: s.name },
          },
        ];
      }),
    },
  };
}

/** Price per m² of physical area (UN/CEFACT unit code MTK), one offer per washing option. */
function sizedOffer(p: PriceItem) {
  return {
    "@type": "Offer",
    name: p.label,
    priceCurrency: "IDR",
    priceSpecification: { "@type": "UnitPriceSpecification", price: p.amount, priceCurrency: "IDR", unitCode: "MTK", unitText: "m²" },
  };
}

export function serviceSchema(service: Service) {
  const prices = visiblePrices(service, { preview: false }).filter((p) => !p.addOnOf && !p.accessory);
  const low = startingPrice(service, { preview: false });
  const high = prices.length ? Math.max(...prices.map((p) => p.amount)) : null;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absoluteUrl(service.path)}#service`,
    name: service.name,
    serviceType: service.name,
    description: service.summary,
    url: absoluteUrl(service.path),
    provider: { "@id": BUSINESS_ID },
    areaServed: areaServed(),
    ...(low !== null && high !== null
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "IDR",
            lowPrice: low,
            highPrice: high,
            offerCount: prices.length,
            ...(prices.some((p) => p.dimensions) ? { offers: prices.filter((p) => p.dimensions).map(sizedOffer) } : {}),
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
