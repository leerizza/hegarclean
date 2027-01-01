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
  /** Google Maps listing, by the profile's own id (CID). Link supplied by the owner on 2027-01-02. */
  googleMapsUrl: "https://www.google.com/maps?cid=11370293651977646397",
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
  // Count stays null (not shown, no aggregateRating in schema): on 2027-01-02 the
  // total of 14 still included a review from the owner's own account.
  googleReviewCount: null,
  // Google Maps profile, checked 2027-01-02: every review is 5 stars. Update when it changes.
  googleRating: 5.0,
  customersServed: null,
};
