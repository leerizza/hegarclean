/**
 * Business identity (NAP) — one source for the header, footer, schema markup
 * and WhatsApp links so the name/address/phone stay consistent with the
 * Google Business Profile.
 */
export const site = {
  name: "Hegar Clean",
  legalName: "Hegar Clean",
  tagline: "Kebersihan sebagian dari ketagihan",
  description:
    "Jasa cuci sofa, kasur, karpet, dan jok mobil panggilan di Bandung, Cimahi, Lembang, dan sekitarnya. Harga tercantum per item, pemesanan lewat WhatsApp.",
  /** Verified business WhatsApp number in E.164 without "+". */
  whatsapp: "6281779944683",
  phoneDisplay: "0817-7994-4683",
  phoneE164: "+6281779944683",
  email: "admin@hegarclean.site",
  instagram: { handle: "@hegarclean.id", url: "https://instagram.com/hegarclean.id" },
  /**
   * Google Maps listing. Search by name until the owner supplies the profile's
   * share link (maps.app.goo.gl/...): we do not hard-code a place id we have not verified.
   */
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Hegar+Clean+Bandung",
  /**
   * Service-area business (owner, 2026-12-08): the team always travels to the
   * customer and nobody is served at the base. Following Google Business
   * Profile rules, the street address and coordinates are not published;
   * only the district and region are.
   */
  address: {
    locality: "Parongpong",
    subregion: "Kabupaten Bandung Barat",
    region: "Jawa Barat",
    country: "ID",
  },
  /** Confirmed by the owner 2026-12-08: every day, 08.00–17.00 WIB. */
  openingHours: { days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], opens: "08:00", closes: "17:00" },
  openingHoursText: "Setiap hari, 08.00–17.00 WIB",
  timezone: "Asia/Jakarta",
  locale: "id_ID",
} as const;

/**
 * Claims that must be verified by the owner before they appear on the site or
 * in structured data. Leave `null` until a source (e.g. a GBP screenshot) is on file.
 */
export const verifiedClaims: {
  googleReviewCount: number | null;
  googleRating: number | null;
  customersServed: number | null;
} = {
  googleReviewCount: null,
  googleRating: null,
  customersServed: null,
};
