/**
 * Service coverage. Only `verified: true` areas are shown publicly or get a
 * landing page. The six verified areas were listed on the previous live site;
 * the rest come from master spec §7 and await owner confirmation.
 */
export interface ServiceArea {
  slug: string;
  name: string;
  verified: boolean;
  /** Has its own landing page (only for verified areas with distinct, useful content). */
  landingPage: boolean;
  districts: string[];
  /** Area-specific notes that make the page genuinely useful (no keyword stuffing). */
  intro?: string;
  notes?: string[];
}

export const operationalBases = [
  { id: "sariwangi", name: "Basecamp Sariwangi (Parongpong)", lat: -6.8522584, lng: 107.5768808 },
];

export const serviceAreas: ServiceArea[] = [
  {
    slug: "bandung",
    name: "Kota Bandung",
    verified: true,
    landingPage: true,
    districts: ["Sukajadi", "Setiabudi", "Sukasari", "Cidadap", "Coblong (Dago)", "Cicendo", "Bandung Wetan", "Sumur Bandung"],
    intro:
      "Tim Hegar Clean berangkat dari Sariwangi, sehingga Bandung bagian utara dan tengah seperti Setiabudi, Sukajadi dan Dago bisa kami jangkau dengan cepat. Untuk wilayah timur dan selatan Bandung, jadwal dan biaya transport dikonfirmasi admin terlebih dulu.",
    notes: [
      "Cocok untuk rumah tapak, kos dan apartemen — tim membawa mesin ekstraksi dan vakum sendiri.",
      "Untuk apartemen, mohon informasikan aturan pengelola (jam kerja, lift barang, izin masuk) saat booking.",
    ],
  },
  {
    slug: "cimahi",
    name: "Cimahi",
    verified: true,
    landingPage: true,
    districts: ["Cimahi Utara", "Cimahi Tengah", "Cimahi Selatan"],
    intro:
      "Cimahi berada dekat dengan basecamp kami di Bandung Barat. Layanan cuci sofa, kasur, karpet dan jok mobil tersedia untuk rumah maupun kos di Cimahi Utara, Tengah dan Selatan.",
    notes: ["Order mulai Rp300.000 bebas ongkos transport; di bawah itu ongkos dikonfirmasi admin sesuai alamat."],
  },
  {
    slug: "lembang",
    name: "Lembang",
    verified: true,
    landingPage: true,
    districts: ["Lembang", "Cikole", "Jayagiri", "Gudangkahuripan", "Kayuambon"],
    intro:
      "Udara Lembang yang lembap membuat sofa, kasur dan karpet lebih mudah berbau apak dan berjamur. Kami melayani rumah, villa dan penginapan di Lembang dengan proses ekstraksi yang menyisakan kelembapan seminimal mungkin.",
    notes: [
      "Villa dan penginapan dengan banyak kasur atau sofa: kirim jumlah unit via WhatsApp agar kami siapkan tim dan waktu yang cukup.",
      "Waktu kering bisa lebih lama di cuaca dingin; buka jendela atau nyalakan kipas setelah pencucian.",
    ],
  },
  { slug: "padalarang", name: "Padalarang", verified: true, landingPage: false, districts: [] },
  { slug: "bandung-barat", name: "Bandung Barat", verified: true, landingPage: false, districts: [] },
  { slug: "parongpong", name: "Parongpong", verified: true, landingPage: false, districts: [] },
  // Master spec §7 — pending owner verification.
  ...["Dago", "Antapani", "Buahbatu", "Arcamanik", "Cibiru", "Ujungberung", "Pasteur", "Cileunyi", "Bojongsoang"].map(
    (name): ServiceArea => ({
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      name,
      verified: false,
      landingPage: false,
      districts: [],
    }),
  ),
];

export const verifiedAreas = () => serviceAreas.filter((a) => a.verified);
export const areaLandingPages = () => serviceAreas.filter((a) => a.verified && a.landingPage);
