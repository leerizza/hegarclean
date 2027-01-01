/**
 * Service coverage. Only `verified: true` areas are shown publicly or get a
 * landing page. The six original areas were listed on the previous live site;
 * on 2026-12-09 the owner confirmed Bandung timur/selatan and Kabupaten Bandung.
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
    districts: [
      "Sukajadi (Pasteur)",
      "Setiabudi",
      "Sukasari",
      "Cidadap",
      "Coblong (Dago)",
      "Cicendo",
      "Bandung Wetan",
      "Sumur Bandung",
      "Antapani",
      "Arcamanik",
      "Ujungberung",
      "Cibiru",
      "Buahbatu",
    ],
    intro:
      "Kami melayani seluruh Kota Bandung, dari Setiabudi, Pasteur, dan Dago di utara sampai Antapani, Arcamanik, Ujungberung, Cibiru, dan Buahbatu di timur dan selatan. Tim berangkat dari Sariwangi, jadi untuk Bandung timur dan selatan sebaiknya pesan lebih awal supaya jadwalnya pas.",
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
  {
    slug: "kabupaten-bandung",
    name: "Kabupaten Bandung",
    verified: true,
    landingPage: true,
    districts: ["Cileunyi", "Bojongsoang", "Dayeuhkolot", "Baleendah"],
    intro:
      "Kami juga datang ke Kabupaten Bandung yang berbatasan dengan Kota Bandung, seperti Cileunyi, Bojongsoang, Dayeuhkolot, dan Baleendah. Cuci sofa, kasur, karpet, dan jok mobil dikerjakan langsung di rumah, kos, atau kontrakan.",
    notes: [
      "Untuk alamat yang lebih jauh, misalnya Soreang, Banjaran, atau Majalaya, tanyakan jadwal dan biaya transport lewat WhatsApp dulu.",
      "Kirim titik lokasi (share location) saat memesan supaya admin bisa memperkirakan waktu perjalanan tim.",
    ],
  },
  { slug: "padalarang", name: "Padalarang", verified: true, landingPage: false, districts: [] },
  { slug: "bandung-barat", name: "Bandung Barat", verified: true, landingPage: false, districts: [] },
  {
    slug: "parongpong",
    name: "Parongpong",
    verified: true,
    landingPage: true,
    districts: ["Sariwangi", "Ciwaruga", "Cihanjuang", "Cihanjuang Rahayu", "Cigugur Girang", "Cihideung", "Karyawangi"],
    intro:
      "Basecamp Hegar Clean ada di Sariwangi, Parongpong, jadi ini area terdekat dari tim kami. Sofa, kasur, dan karpet dicuci langsung di rumah atau kos Anda. Mesin, vakum, dan bahan pembersih kami yang bawa.",
    notes: [
      "Gratis biaya transport untuk pesanan mulai Rp300.000. Di bawah itu, biaya transport dikonfirmasi admin sesuai alamat.",
      "Pesanan kecil bisa digabung supaya mencapai batas gratis transport, misalnya kasur 160×200 dengan satu bantal.",
      "Udara Parongpong bisa sangat lembap di musim hujan. Buka jendela atau nyalakan kipas setelah pencucian supaya lebih cepat kering.",
    ],
  },
];

export const verifiedAreas = () => serviceAreas.filter((a) => a.verified);
export const areaLandingPages = () => serviceAreas.filter((a) => a.verified && a.landingPage);
