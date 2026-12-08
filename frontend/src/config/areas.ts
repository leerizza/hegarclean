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
      "Tim kami berangkat dari Sariwangi, jadi Bandung bagian utara dan tengah seperti Setiabudi, Sukajadi, dan Dago lebih mudah dijangkau. Untuk Bandung timur dan selatan, jadwal dan biaya transport dikonfirmasi admin dulu.",
    notes: [
      "Bisa untuk rumah, kos, dan apartemen. Tim membawa mesin ekstraksi dan vakum sendiri.",
      "Untuk apartemen, sampaikan aturan pengelola gedung (jam kerja, lift barang, izin masuk) saat memesan.",
    ],
  },
  {
    slug: "cimahi",
    name: "Cimahi",
    verified: true,
    landingPage: true,
    districts: ["Cimahi Utara", "Cimahi Tengah", "Cimahi Selatan"],
    intro:
      "Cimahi dekat dengan basecamp kami di Bandung Barat. Cuci sofa, kasur, karpet, dan jok mobil tersedia untuk rumah dan kos di Cimahi Utara, Cimahi Tengah, dan Cimahi Selatan.",
    notes: ["Gratis biaya transport untuk pesanan mulai Rp300.000. Di bawah itu, biaya transport dikonfirmasi admin sesuai alamat."],
  },
  {
    slug: "lembang",
    name: "Lembang",
    verified: true,
    landingPage: true,
    districts: ["Lembang", "Cikole", "Jayagiri", "Gudangkahuripan", "Kayuambon"],
    intro:
      "Udara Lembang yang dingin dan lembap membuat sofa, kasur, dan karpet lebih mudah berbau apak. Kami melayani rumah, villa, dan penginapan di Lembang. Mesin ekstraksi langsung menyedot kembali air cucian, jadi sisa kelembapannya lebih sedikit.",
    notes: [
      "Untuk villa atau penginapan dengan banyak kasur atau sofa, kirim jumlah unitnya lewat WhatsApp supaya kami bisa menyiapkan tim dan waktu yang cukup.",
      "Di cuaca dingin, waktu kering bisa lebih lama. Buka jendela atau nyalakan kipas setelah pencucian.",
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
