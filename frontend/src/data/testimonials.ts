/**
 * Testimonials and before/after portfolio. Only entries with a verifiable
 * source (customer consent on file, real photos taken by the team) may be
 * added. The previous site's four testimonials and AI-generated before/after
 * image had no source and were removed — see docs/AUDIT.md.
 */
export interface Testimonial {
  customerName: string; // first name or initials, with consent
  area: string;
  serviceId: string;
  text: string;
  source: "google" | "whatsapp" | "instagram";
  consentOnFile: true;
}

export interface PortfolioItem {
  serviceId: string;
  title: string;
  before: { src: string; alt: string };
  after: { src: string; alt: string };
  area?: string;
}

export const testimonials: Testimonial[] = [];
export const portfolio: PortfolioItem[] = [];
