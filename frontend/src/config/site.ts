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
  email: "hegarclean@gmail.com",
  instagram: { handle: "@hegarclean.id", url: "https://instagram.com/hegarclean.id" },
  /** Google Maps listing (search by name, avoids hard-coding a place id we have not verified). */
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Hegar+Clean+Sariwangi+Bandung",
  address: {
    streetAddress: "The Sariwangi Village, Jl. Mekarwangi Desa No.23 Blok 4, RT.02/RW.12, Sariwangi",
    locality: "Kec. Parongpong, Kabupaten Bandung Barat",
    region: "Jawa Barat",
    postalCode: "40559",
    country: "ID",
  },
  geo: { latitude: -6.8522584, longitude: 107.5768808 },
  /** Opening time as published on the previous site ("Buka jam 08.00"). Days and closing time are NOT confirmed. */
  openingHoursText: "Buka mulai pukul 08.00. Jadwal dikonfirmasi lewat WhatsApp.",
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
