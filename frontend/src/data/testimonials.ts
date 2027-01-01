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
  /** Also shown on the homepage; the service page shows all of its own items. */
  featured?: boolean;
}

export const testimonials: Testimonial[] = [];
// Photos from the owner's Google Drive (2027-01-01), cropped so no house number or overlay text is visible.
export const portfolio: PortfolioItem[] = [
  {
    serviceId: "cuci-sofa",
    title: "Sofa L cokelat",
    before: { src: "/images/hasil/cuci-sofa-l-cokelat-sebelum.webp", alt: "Sofa L kain cokelat dengan bekas noda air di dudukan, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-sofa-l-cokelat-sesudah.webp", alt: "Dudukan sofa L kain cokelat setelah dicuci, bekas noda tidak lagi terlihat" },
    featured: true,
  },
  {
    serviceId: "cuci-kasur",
    title: "Kasur dengan noda kuning",
    before: { src: "/images/hasil/cuci-kasur-noda-kuning-sebelum.webp", alt: "Permukaan kasur putih bermotif dengan noda kekuningan, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-kasur-noda-kuning-sesudah.webp", alt: "Permukaan kasur putih bermotif yang sama setelah dicuci, noda kuning jauh berkurang" },
    featured: true,
  },
  {
    serviceId: "cuci-sofa",
    title: "Sofa biru 3 dudukan",
    before: { src: "/images/hasil/cuci-sofa-biru-3-dudukan-sebelum.webp", alt: "Sofa kain biru 3 dudukan yang kusam kecokelatan, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-sofa-biru-3-dudukan-sesudah.webp", alt: "Sofa kain biru 3 dudukan setelah dicuci, warna birunya kembali terlihat" },
    featured: true,
  },
  {
    serviceId: "cuci-sofa",
    title: "Sofa krem 1 dudukan",
    before: { src: "/images/hasil/cuci-sofa-krem-1-dudukan-sebelum.webp", alt: "Sofa krem 1 dudukan dengan noda di dudukan, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-sofa-krem-1-dudukan-sesudah.webp", alt: "Sofa krem 1 dudukan setelah dicuci, noda di dudukan tidak lagi terlihat" },
    featured: true,
  },
  {
    serviceId: "cuci-sofa",
    title: "Sofa 2 dudukan abu kecokelatan",
    before: { src: "/images/hasil/cuci-sofa-2-dudukan-sebelum.webp", alt: "Sofa 2 dudukan abu kecokelatan yang kusam, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-sofa-2-dudukan-sesudah.webp", alt: "Sofa 2 dudukan abu kecokelatan setelah dicuci" },
  },
  {
    serviceId: "cuci-sofa",
    title: "Sofa merah bata",
    before: { src: "/images/hasil/cuci-sofa-merah-bata-sebelum.webp", alt: "Sofa merah bata dengan noda hitam di sandaran dan dudukan, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-sofa-merah-bata-sesudah.webp", alt: "Sofa merah bata setelah dicuci, noda hitam jauh berkurang" },
  },
  {
    serviceId: "cuci-sofa",
    title: "Sofabed abu-abu",
    before: { src: "/images/hasil/cuci-sofabed-abu-sebelum.webp", alt: "Sofabed abu-abu yang kusam, sebelum dicuci" },
    after: { src: "/images/hasil/cuci-sofabed-abu-sesudah.webp", alt: "Sofabed abu-abu setelah dicuci" },
  },
];
