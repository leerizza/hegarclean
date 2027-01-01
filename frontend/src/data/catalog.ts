/**
 * Service catalog — single source of truth for public pages, the price list,
 * the estimate calculator, the sitemap and schema markup.
 *
 * Approval rules (master spec §5, §31):
 *  - Prices from the previous live site are owner-approved → `approved`.
 *  - Prices from the master spec are seed data → `proposed`, never shown publicly.
 *  - A service is public only when `status: "published"` AND `operational: true`
 *    AND it has at least one approved price.
 *
 * Phase 3 moves this data into the database behind the admin dashboard; the
 * shape is kept identical so the pages do not change.
 */
import { carpetRate } from "@/config/carpet-pricing";
import { formatRupiah } from "@/lib/money";
import type { Service, ServiceCategory } from "@/lib/types";

export const categories: ServiceCategory[] = [
  { id: "furniture", name: "Cuci Furnitur", description: "Sofa, kasur, karpet, dan kursi dicuci di tempat." },
  { id: "vehicle", name: "Cuci Interior Kendaraan", description: "Jok mobil dicuci di garasi atau halaman rumah." },
  { id: "residential", name: "Cleaning Rumah, Kos, dan Apartemen", description: "General cleaning dan deep cleaning untuk rumah, kos, dan apartemen." },
  { id: "specialized", name: "Cleaning Khusus", description: "Kamar mandi, dapur, kaca, balkon, dan gorden." },
  { id: "commercial", name: "Cleaning Komersial", description: "Kantor, hotel, guest house, kos, dan properti sewa." },
  { id: "recurring", name: "Cleaning Berkala", description: "Jadwal rutin mingguan atau bulanan." },
];

const commonFurnitureInclusions = [
  "Debu disedot dengan vakum sebelum dicuci",
  "Pencucian dengan mesin ekstraksi: cairan disemprotkan, lalu kotoran dan air disedot kembali",
  "Penanganan noda ringan",
  "Alat dan bahan pembersih dibawa tim",
];

const commonFurnitureExclusions = [
  "Noda permanen, warna luntur, atau kerusakan bahan yang sudah ada sebelumnya",
  "Perbaikan jahitan, busa, atau rangka",
  "Memindahkan furnitur berat antarlantai",
];

/** "Rp32.000/m² untuk satu sisi dan Rp64.000/m² untuk dua sisi", derived from the carpet tariff. */
const carpetRateText = `${formatRupiah(carpetRate(1))}/m² untuk satu sisi dan ${formatRupiah(carpetRate(2))}/m² untuk dua sisi`;

export const services: Service[] = [
  /* ------------------------------------------------------------------------ */
  /* Published — existing, owner-approved services                            */
  /* ------------------------------------------------------------------------ */
  {
    id: "cuci-sofa",
    path: "/cuci-sofa",
    name: "Cuci Sofa",
    category: "furniture",
    status: "published",
    operational: true,
    minimumOrderCategory: "furniture",
    summary: "Sofa dicuci di tempat dengan mesin ekstraksi, tidak perlu diangkut keluar rumah. Harga dihitung per dudukan.",
    description: [
      "Keringat, debu, remah makanan, dan bulu hewan lama-lama masuk ke serat kain dan busa sofa. Kotoran ini tidak cukup dibersihkan dengan sikat atau vakum biasa.",
      "Tim kami datang membawa mesin ekstraksi. Cairan pembersih disemprotkan ke serat, lalu kotoran dan airnya langsung disedot kembali. Karena sisa airnya sedikit, sofa lebih cepat kering.",
      "Sofa biasa dihitung per dudukan, sedangkan sofa L dan sofabed dihitung per unit. Ukuran jumbo berlaku untuk dudukan yang lebih lebar atau lebih dalam dari ukuran umum.",
    ],
    prices: [
      { id: "sofa-standard", label: "Sofa standar", model: "per_unit", amount: 95_000, unit: "dudukan", approval: "approved" },
      { id: "sofa-jumbo", label: "Sofa jumbo", model: "per_unit", amount: 110_000, unit: "dudukan", approval: "approved" },
      { id: "sofa-l-standard", label: "Sofa L standar", model: "per_unit", amount: 375_000, unit: "unit", approval: "approved" },
      { id: "sofa-l-jumbo", label: "Sofa L jumbo", model: "per_unit", amount: 450_000, unit: "unit", approval: "approved" },
      { id: "sofabed-standard", label: "Sofabed standar", model: "per_unit", amount: 315_000, unit: "unit", approval: "approved" },
      { id: "sofabed-jumbo", label: "Sofabed jumbo", model: "per_unit", amount: 420_000, unit: "unit", approval: "approved" },
      // Master spec §5 price — rejected by the owner on 2026-12-08 (existing prices stay).
      { id: "sofa-kain", label: "Sofa kain", model: "per_unit", amount: 75_000, unit: "dudukan", approval: "rejected" },
      // Price list 2026-12-08: sofa kulit Rp125.000/dudukan (owner-approved).
      { id: "sofa-kulit", label: "Sofa kulit", model: "per_unit", amount: 125_000, unit: "dudukan", approval: "approved" },
    ],
    estimatedDuration: "Sekitar 30–45 menit untuk sofa 3 dudukan",
    inclusions: commonFurnitureInclusions,
    exclusions: commonFurnitureExclusions,
    related: ["cuci-kasur", "cuci-karpet", "cuci-kursi"],
    faqs: [
      {
        q: "Berapa lama sofa kering setelah dicuci?",
        a: "Biasanya 3–5 jam, tergantung bahan, ketebalan busa, dan sirkulasi udara di ruangan. Buka jendela atau nyalakan kipas supaya lebih cepat kering.",
      },
      {
        q: "Apakah sofa kulit bisa dicuci?",
        a: "Bisa, Rp125.000 per dudukan. Sofa kulit ditangani dengan cara dan bahan yang berbeda dari sofa kain. Kirim foto sofanya lewat WhatsApp supaya admin bisa memastikan jenis kulitnya.",
      },
      {
        q: "Apakah semua noda pasti hilang?",
        a: "Tidak selalu. Noda ringan biasanya terangkat, tetapi noda lama, tinta, atau noda yang sudah mengubah warna kain mungkin hanya memudar. Tim akan memberi tahu kondisinya sebelum mulai mencuci.",
      },
    ],
    seo: {
      title: "Jasa Cuci Sofa Panggilan Bandung, Mulai Rp95.000/Dudukan",
      description:
        "Cuci sofa panggilan di Bandung, Cimahi, dan Lembang. Sofa dicuci di rumah dengan mesin ekstraksi, mulai Rp95.000 per dudukan. Pesan lewat WhatsApp.",
      primaryQuery: "jasa cuci sofa bandung",
    },
  },
  {
    id: "cuci-kasur",
    path: "/cuci-kasur",
    name: "Cuci Kasur dan Spring Bed",
    category: "furniture",
    status: "published",
    operational: true,
    minimumOrderCategory: "furniture",
    summary: "Kasur dan spring bed dicuci di kamar, tidak perlu diangkat keluar. Harga sesuai ukuran kasur.",
    description: [
      "Keringat, sel kulit mati, dan debu menumpuk di kasur tanpa terlihat. Berbeda dengan sprei, kasur tidak bisa dicuci sendiri di mesin cuci.",
      "Permukaan kasur divakum dulu untuk mengangkat debu, lalu dicuci dengan mesin ekstraksi. Kasur tetap di kamar dan bisa dipakai lagi setelah kering.",
      "Harga mengikuti ukuran kasur. Bantal, guling, dan headboard bisa dicuci di kunjungan yang sama.",
    ],
    prices: [
      { id: "kasur-100", label: "Kasur 100×200", model: "per_unit", amount: 235_000, unit: "kasur", approval: "approved" },
      { id: "kasur-120", label: "Kasur 120×200", model: "per_unit", amount: 255_000, unit: "kasur", approval: "approved" },
      { id: "kasur-140", label: "Kasur 140×200", model: "per_unit", amount: 275_000, unit: "kasur", approval: "approved" },
      { id: "kasur-160", label: "Kasur 160×200", model: "per_unit", amount: 295_000, unit: "kasur", approval: "approved" },
      { id: "kasur-180", label: "Kasur 180×200", model: "per_unit", amount: 315_000, unit: "kasur", approval: "approved" },
      { id: "kasur-200", label: "Kasur 200×200", model: "per_unit", amount: 335_000, unit: "kasur", approval: "approved" },
      { id: "bantal", label: "Bantal", model: "per_unit", amount: 19_000, unit: "buah", approval: "approved", accessory: true },
      { id: "guling", label: "Guling", model: "per_unit", amount: 24_000, unit: "buah", approval: "approved", accessory: true },
      // Master spec §5 prices — rejected by the owner on 2026-12-08 (existing prices stay).
      { id: "kasur-single", label: "Kasur single", model: "per_unit", amount: 125_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-double", label: "Kasur double", model: "per_unit", amount: 150_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-queen", label: "Kasur queen", model: "per_unit", amount: 175_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-king", label: "Kasur king", model: "per_unit", amount: 200_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-super-king", label: "Kasur super king", model: "per_unit", amount: 250_000, unit: "kasur", approval: "rejected" },
      { id: "headboard", label: "Headboard", model: "per_unit", amount: 100_000, unit: "unit", approval: "approved", accessory: true },
      { id: "vacuum-tungau", label: "Vacuum tungau tanpa cuci", model: "per_unit", amount: 100_000, unit: "kasur", approval: "approved", accessory: true },
    ],
    estimatedDuration: "Sekitar 30–60 menit per kasur, tergantung ukuran",
    inclusions: commonFurnitureInclusions,
    exclusions: commonFurnitureExclusions,
    related: ["cuci-sofa", "cuci-karpet"],
    faqs: [
      {
        q: "Ada layanan vakum saja, tanpa dicuci?",
        a: "Ada, Rp100.000 per kasur. Debu dan tungau disedot dengan vakum tanpa pencucian basah, jadi kasur bisa langsung dipakai. Harga cuci kasur sudah termasuk vakum.",
      },
      {
        q: "Kapan kasur bisa dipakai lagi?",
        a: "Setelah kering. Lama keringnya tergantung ketebalan kasur dan kelembapan ruangan; di daerah dingin seperti Lembang biasanya lebih lama. Tim akan memberi perkiraan waktunya setelah selesai mencuci.",
      },
      {
        q: "Saya tidak tahu ukuran kasurnya. Bagaimana?",
        a: "Ukur panjang dan lebar kasur, atau kirim fotonya lewat WhatsApp. Admin akan membantu menentukan harganya.",
      },
      {
        q: "Bantal dan guling bisa sekalian dicuci?",
        a: "Bisa. Bantal Rp19.000 dan guling Rp24.000 per buah, dikerjakan di kunjungan yang sama.",
      },
    ],
    seo: {
      title: "Jasa Cuci Kasur dan Spring Bed Bandung, Mulai Rp235.000",
      description:
        "Cuci kasur dan spring bed panggilan di Bandung dan sekitarnya. Kasur divakum, lalu dicuci dengan mesin ekstraksi di kamar. Mulai Rp235.000.",
      primaryQuery: "jasa cuci kasur bandung",
    },
  },
  {
    id: "cuci-karpet",
    path: "/cuci-karpet",
    name: "Cuci Karpet",
    category: "furniture",
    status: "published",
    operational: true,
    minimumOrderCategory: "furniture",
    summary: `Karpet dicuci di tempat dengan mesin ekstraksi. Harganya ${carpetRateText}, dihitung dari luas karpet.`,
    description: [
      "Pasir, debu, dan bau dari alas kaki atau hewan peliharaan turun sampai ke dasar serat karpet. Akibatnya, warna karpet kusam dan muncul bau apak, apalagi di musim hujan.",
      "Karpet divakum dulu, lalu dicuci dengan mesin ekstraksi di tempat. Pengerjaan standarnya dua sisi, depan dan belakang; kalau cukup satu sisi, pilih satu sisi saat memesan.",
      "Ukur panjang dan lebar karpet dalam meter, lalu masukkan ke kalkulator di halaman Harga untuk melihat perkiraan biayanya.",
    ],
    prices: [
      // Tariff 2027 (owner, 2026-12-29). Two sides is the default, so it comes first.
      { id: "karpet-dua-sisi", label: "Karpet dua sisi", model: "per_m2", amount: carpetRate(2), unit: "m²", approval: "approved", dimensions: true, sides: 2 },
      { id: "karpet-satu-sisi", label: "Karpet satu sisi", model: "per_m2", amount: carpetRate(1), unit: "m²", approval: "approved", dimensions: true, sides: 1 },
      // Retired 2026-12-29: no new bookings. Stored bookings keep their own price snapshot.
      { id: "karpet-meter", label: "Karpet (tarif lama per meter)", model: "per_meter", amount: 30_000, unit: "meter", approval: "rejected", qtyDecimals: 1 },
      // Price list 2026-12-08 per-m² drafts by carpet type: never approved, never public.
      { id: "karpet-standar-m2", label: "Karpet standar", model: "per_m2", amount: 35_000, unit: "m²", approval: "proposed", qtyDecimals: 1 },
      { id: "karpet-tebal-m2", label: "Karpet tebal", model: "per_m2", amount: 45_000, unit: "m²", approval: "proposed", qtyDecimals: 1 },
      { id: "karpet-shaggy-m2", label: "Karpet bulu/shaggy", model: "per_m2", amount: 50_000, unit: "m²", approval: "proposed", qtyDecimals: 1 },
      { id: "karpet-premium-m2", label: "Karpet premium", model: "per_m2", amount: 60_000, unit: "m²", approval: "proposed", qtyDecimals: 1 },
    ],
    estimatedDuration: "Tergantung ukuran karpet",
    inclusions: commonFurnitureInclusions,
    exclusions: [...commonFurnitureExclusions, "Karpet sutra atau karpet antik (tanyakan dulu ke admin)"],
    related: ["cuci-sofa", "cuci-kasur"],
    faqs: [
      {
        q: "Bagaimana biaya cuci karpet dihitung?",
        a: `Panjang × lebar karpet dalam meter, dikali tarifnya: ${carpetRateText}. Contoh: karpet 2 × 2 m luasnya 4 m², jadi cuci dua sisi ${formatRupiah(4 * carpetRate(2))}. Minimal pemesanan cuci furnitur tetap berlaku.`,
      },
      {
        q: "Dicuci satu sisi atau dua sisi?",
        a: "Standarnya dua sisi, depan dan belakang. Kalau hanya perlu satu sisi, pilih \"Karpet satu sisi\" di kalkulator atau sampaikan ke admin.",
      },
      {
        q: "Apakah karpetnya dibawa untuk dicuci di tempat lain?",
        a: "Tidak. Karpet dicuci di rumah atau kantor dengan mesin ekstraksi.",
      },
    ],
    seo: {
      title: `Jasa Cuci Karpet Panggilan Bandung, ${formatRupiah(carpetRate(1))}/m² per Sisi`,
      description:
        `Cuci karpet di tempat di Bandung, Cimahi, dan Lembang dengan mesin ekstraksi. ${formatRupiah(carpetRate(1))}/m² satu sisi, ${formatRupiah(carpetRate(2))}/m² dua sisi.`,
      primaryQuery: "jasa cuci karpet bandung",
    },
  },
  {
    id: "cuci-jok-mobil",
    path: "/cuci-jok-mobil",
    name: "Cuci Jok Mobil",
    category: "vehicle",
    status: "published",
    operational: true,
    minimumOrderCategory: "furniture",
    summary: "Jok mobil berbahan kain dicuci di garasi atau halaman rumah. Harga dihitung per jok.",
    description: [
      "Tumpahan minuman, remah makanan, dan keringat mudah menempel di jok mobil. Karena kabin sering tertutup, baunya juga cepat terasa.",
      "Tim kami mencuci jok kain di garasi atau halaman rumah dengan vakum dan mesin ekstraksi.",
    ],
    prices: [{ id: "jok-mobil", label: "Jok mobil", model: "per_unit", amount: 80_000, unit: "jok", approval: "approved" }],
    inclusions: ["Vakum jok dan sela-selanya", "Pencucian jok dengan mesin ekstraksi", "Penanganan noda ringan"],
    exclusions: ["Plafon, dasbor, dan karpet dasar mobil (tanyakan ke admin)", "Jok kulit yang sudah retak atau mengelupas"],
    related: ["cuci-sofa", "cuci-karpet"],
    faqs: [
      {
        q: "Bagaimana jumlah jok dihitung?",
        a: "Setiap kursi dihitung satu jok. Bangku belakang yang menyatu biasanya dihitung sesuai jumlah dudukannya. Admin akan memastikannya lewat WhatsApp.",
      },
    ],
    seo: {
      title: "Jasa Cuci Jok Mobil Panggilan Bandung, Rp80.000 per Jok",
      description:
        "Cuci jok mobil di rumah Anda di Bandung dan sekitarnya. Jok divakum, lalu dicuci dengan mesin ekstraksi. Rp80.000 per jok. Pesan lewat WhatsApp.",
      primaryQuery: "cuci jok mobil bandung",
    },
  },

  /* ------------------------------------------------------------------------ */
  /* Cleaning services — master spec §4/§5 prices, approved by the owner and  */
  /* opened on 2026-12-08 (team and equipment ready).                         */
  /* ------------------------------------------------------------------------ */
  {
    id: "cleaning-rumah",
    path: "/jasa-cleaning/rumah",
    name: "Cleaning Rumah",
    category: "residential",
    status: "published",
    operational: true,
    minimumOrderCategory: "general_rumah",
    summary: "General cleaning per jam atau deep cleaning sesuai tipe rumah. Alat dan bahan dibawa petugas.",
    description: [
      "General cleaning untuk perawatan rutin: menyapu, mengepel, mengelap debu di perabot, membersihkan kamar mandi dan dapur ringan, lalu merapikan ruangan. Tarifnya per jam, minimal 2 jam, dikerjakan oleh 1 petugas.",
      "Deep cleaning untuk rumah yang sudah lama tidak dibersihkan menyeluruh: kerak kamar mandi, lemak di dapur, debu di sudut, kusen, jendela, dan kolong perabot. Harganya mulai dari tipe rumah, lalu disesuaikan dengan kondisi setelah admin melihat foto.",
      "Waktu tambahan bisa dipesan bersama paket utama. Untuk jadwal rutin setiap minggu, lihat paket langganan.",
    ],
    prices: [
      { id: "rumah-2j", label: "Cleaning rumah 2 jam", model: "fixed", amount: 135_000, approval: "approved", hours: 2, workers: 1 },
      { id: "rumah-3j", label: "Cleaning rumah 3 jam", model: "fixed", amount: 185_000, approval: "approved", hours: 3, workers: 1 },
      { id: "rumah-4j", label: "Cleaning rumah 4 jam", model: "fixed", amount: 235_000, approval: "approved", hours: 4, workers: 1 },
      { id: "rumah-5j", label: "Cleaning rumah 5 jam", model: "fixed", amount: 290_000, approval: "approved", hours: 5, workers: 1 },
      { id: "rumah-6j", label: "Cleaning rumah 6 jam", model: "fixed", amount: 345_000, approval: "approved", hours: 6, workers: 1 },
      { id: "rumah-8j", label: "Cleaning rumah 8 jam", model: "fixed", amount: 450_000, approval: "approved", hours: 8, workers: 1 },
      {
        id: "tambah-1j",
        label: "Tambahan 1 jam",
        model: "per_hour",
        amount: 60_000,
        unit: "jam",
        approval: "approved",
        hours: 1,
        addOnOf: ["rumah-2j", "rumah-3j", "rumah-4j", "rumah-5j", "rumah-6j", "rumah-8j", "kos-2j", "kos-3j", "apartemen-2j"],
      },
      { id: "deep-rumah-21", label: "Deep cleaning rumah tipe 21", model: "starting_at", amount: 350_000, approval: "approved" },
      { id: "deep-rumah-36", label: "Deep cleaning rumah tipe 36", model: "starting_at", amount: 550_000, approval: "approved" },
      { id: "deep-rumah-45", label: "Deep cleaning rumah tipe 45", model: "starting_at", amount: 675_000, approval: "approved" },
      { id: "deep-rumah-60", label: "Deep cleaning rumah tipe 60", model: "starting_at", amount: 900_000, approval: "approved" },
      { id: "deep-rumah-90", label: "Deep cleaning rumah tipe 90", model: "starting_at", amount: 1_350_000, approval: "approved" },
      { id: "deep-rumah-120", label: "Deep cleaning rumah tipe 120", model: "starting_at", amount: 1_800_000, approval: "approved" },
    ],
    workers: 1,
    estimatedDuration: "Minimal 2 jam",
    inclusions: [
      "1 petugas untuk general cleaning",
      "Alat dan bahan pembersih standar dibawa petugas",
      "General cleaning: menyapu, mengepel, mengelap debu, kamar mandi, dan dapur ringan",
      "Deep cleaning: kerak, lemak, dan sudut ruangan dibersihkan menyeluruh",
    ],
    exclusions: [
      "Cuci sofa, kasur, dan karpet (layanan terpisah, bisa dipesan di kunjungan yang sama)",
      "Membersihkan bagian tinggi yang memerlukan perancah",
      "Memindahkan barang berat antarlantai",
      "Tambahan 1 jam tanpa paket utama",
    ],
    related: ["cleaning-kos", "cleaning-kamar-mandi", "cuci-sofa"],
    faqs: [
      {
        q: "Apa bedanya general cleaning dan deep cleaning?",
        a: "General cleaning untuk rumah yang rutin dibersihkan, dihitung per jam. Deep cleaning untuk pembersihan menyeluruh, termasuk kerak dan noda yang sulit hilang, dihitung per tipe rumah.",
      },
      {
        q: "Apakah saya perlu menyediakan alat dan sabun?",
        a: "Tidak perlu. Petugas membawa alat dan bahan pembersih standar. Cukup sediakan air dan listrik.",
      },
      {
        q: "Bisakah durasinya ditambah di tempat?",
        a: "Bisa, Rp60.000 per jam, selama jadwal petugas memungkinkan. Sebaiknya sampaikan saat memesan supaya jadwalnya disiapkan.",
      },
    ],
    seo: {
      title: "Jasa Cleaning Rumah Bandung, Mulai Rp135.000 untuk 2 Jam",
      description:
        "Jasa bersih-bersih rumah panggilan di Bandung. General cleaning mulai Rp135.000 untuk 2 jam, deep cleaning mulai Rp350.000. Alat dibawa petugas.",
      primaryQuery: "jasa cleaning rumah bandung",
    },
  },
  {
    id: "cleaning-kos",
    path: "/jasa-cleaning/kosan",
    name: "Cleaning Kamar Kos",
    category: "residential",
    status: "published",
    operational: true,
    minimumOrderCategory: "general_kos",
    summary: "General cleaning kamar kos 2 jam, atau deep cleaning sebelum dan sesudah pindahan.",
    description: [
      "Kamar kos yang sempit cepat berdebu dan terasa pengap. General cleaning 2 jam oleh 1 petugas mencakup menyapu, mengepel, mengelap debu, merapikan kamar, dan membersihkan kamar mandi dalam.",
      "Deep cleaning cocok sebelum kamar ditempati atau setelah ditinggalkan: debu di sudut, kerak kamar mandi, jendela, dan lantai dibersihkan menyeluruh. Pemilik kos dengan banyak kamar bisa meminta penawaran untuk bisnis.",
    ],
    prices: [
      { id: "kos-2j", label: "Kos Basic, 2 jam", model: "fixed", amount: 135_000, approval: "approved", hours: 2, workers: 1 },
      { id: "kos-3j", label: "Kos Premium, 3 jam", model: "fixed", amount: 185_000, approval: "approved", hours: 3, workers: 1 },
      { id: "deep-kos", label: "Deep cleaning kos", model: "starting_at", amount: 225_000, approval: "approved" },
      { id: "kos-pindahan", label: "Cleaning kos pindahan", model: "starting_at", amount: 250_000, approval: "approved" },
    ],
    workers: 1,
    inclusions: [
      "1 petugas",
      "Alat dan bahan pembersih standar dibawa petugas",
      "Menyapu, mengepel, mengelap debu, dan membersihkan kamar mandi dalam",
    ],
    exclusions: [
      "Cuci kasur (layanan terpisah, bisa dipesan di kunjungan yang sama)",
      "Mencuci pakaian dan barang pribadi",
    ],
    related: ["cuci-kasur", "cleaning-rumah"],
    faqs: [
      {
        q: "Bisa untuk banyak kamar sekaligus?",
        a: "Bisa. Pemilik atau pengelola kos dengan beberapa kamar bisa meminta penawaran lewat halaman Untuk Bisnis, supaya harga dan jadwalnya disesuaikan.",
      },
      {
        q: "Apakah saya harus ada di kamar saat dibersihkan?",
        a: "Sebaiknya Anda atau orang yang dititipi ada di tempat untuk membukakan pintu dan menjaga barang pribadi.",
      },
    ],
    seo: {
      title: "Jasa Cleaning Kamar Kos Bandung, Mulai Rp135.000",
      description:
        "Jasa bersih kamar kos di Bandung: general cleaning 2 jam Rp135.000, deep cleaning mulai Rp225.000 sebelum atau sesudah pindahan. Alat dibawa petugas.",
      primaryQuery: "jasa cleaning kos bandung",
    },
  },
  {
    id: "cleaning-apartemen",
    path: "/jasa-cleaning/apartemen",
    name: "Cleaning Apartemen",
    category: "residential",
    status: "published",
    operational: true,
    minimumOrderCategory: "general_apartemen",
    summary: "General cleaning dan deep cleaning unit apartemen, dari studio sampai 2 BR.",
    description: [
      "General cleaning 2 jam untuk perawatan rutin. Deep cleaning untuk unit yang akan disewakan, baru serah terima, atau sudah lama tidak dibersihkan.",
      "Kami mengikuti aturan pengelola gedung. Izin kerja atau akses tamu diurus oleh pemilik atau penyewa unit. Sampaikan juga jam kerja yang diizinkan gedung saat memesan.",
    ],
    prices: [
      { id: "apartemen-2j", label: "Cleaning apartemen 2 jam", model: "fixed", amount: 135_000, approval: "approved", hours: 2, workers: 1 },
      { id: "deep-studio", label: "Deep cleaning apartemen studio", model: "starting_at", amount: 325_000, approval: "approved" },
      { id: "deep-1br", label: "Deep cleaning apartemen 1 BR", model: "starting_at", amount: 450_000, approval: "approved" },
      { id: "deep-2br", label: "Deep cleaning apartemen 2 BR", model: "starting_at", amount: 600_000, approval: "approved" },
    ],
    inclusions: [
      "Alat dan bahan pembersih standar dibawa petugas",
      "Menyapu, mengepel, mengelap debu, kamar mandi, dan dapur",
      "Deep cleaning: kerak dan sudut ruangan dibersihkan menyeluruh",
    ],
    exclusions: [
      "Kaca luar gedung dan bagian yang hanya bisa dijangkau dari luar",
      "Izin dan biaya akses dari pengelola gedung",
      "Cuci sofa dan kasur (layanan terpisah)",
    ],
    related: ["cuci-sofa", "cuci-kasur"],
    faqs: [
      {
        q: "Bisa untuk unit sewa harian atau bulanan?",
        a: "Bisa. Untuk banyak unit atau jadwal rutin, minta penawaran lewat halaman Untuk Bisnis.",
      },
      {
        q: "Siapa yang mengurus izin dari pengelola apartemen?",
        a: "Pemilik atau penyewa unit. Kirim info aturan gedung lewat WhatsApp supaya petugas datang sesuai ketentuan.",
      },
    ],
    seo: {
      title: "Jasa Cleaning Apartemen Bandung, Studio sampai 2 BR",
      description:
        "Jasa cleaning apartemen di Bandung: general cleaning 2 jam Rp135.000, deep cleaning studio mulai Rp325.000. Petugas mengikuti aturan pengelola gedung.",
      primaryQuery: "jasa cleaning apartemen bandung",
    },
  },
  {
    id: "cleaning-pasca-renovasi",
    path: "/jasa-cleaning/pasca-renovasi",
    name: "Cleaning Pasca Renovasi dan Pindahan",
    category: "residential",
    status: "published",
    operational: true,
    minimumOrderCategory: "deep_cleaning",
    summary: "Membersihkan debu semen, bercak cat, dan sisa material setelah renovasi, atau rumah kosong saat pindahan.",
    description: [
      "Setelah renovasi, debu semen, bercak cat, dan sisa material menempel di lantai, kusen, kaca, dan dinding. Membersihkannya perlu alat dan cara kerja yang berbeda dari bersih-bersih rutin.",
      "Layanan ini juga untuk rumah kosong sebelum ditempati atau rumah yang baru ditinggalkan. Harga dihitung per m² luas bangunan. Kirim foto dan perkiraan luasnya lewat WhatsApp supaya admin bisa memastikan harga dan jumlah petugas.",
    ],
    prices: [
      { id: "pasca-renovasi-m2", label: "Pasca renovasi", model: "per_m2", amount: 25_000, unit: "m²", approval: "approved", minQty: 1 },
      { id: "rumah-kosong-m2", label: "Rumah kosong", model: "per_m2", amount: 15_000, unit: "m²", approval: "approved", minQty: 1 },
      { id: "pindahan-m2", label: "Cleaning pindahan", model: "per_m2", amount: 18_000, unit: "m²", approval: "approved", minQty: 1 },
    ],
    inclusions: [
      "Alat dan bahan pembersih dibawa petugas",
      "Debu semen dan sisa material ringan di lantai, kusen, kaca, dan dinding",
      "Kamar mandi dan dapur di dalam bangunan",
    ],
    exclusions: [
      "Membuang puing dan material bangunan",
      "Bercak cat yang sudah mengering permanen atau merusak permukaan",
      "Memperbaiki kerusakan bangunan",
    ],
    related: ["cleaning-rumah"],
    faqs: [
      {
        q: "Bagaimana luasnya dihitung?",
        a: "Dari luas bangunan yang dibersihkan. Kalau belum tahu pasti, kirim foto dan perkiraan ukuran ruangannya. Admin akan membantu menghitung.",
      },
      {
        q: "Apakah puing renovasi ikut dibuang?",
        a: "Tidak. Puing dan material bangunan perlu diangkut dulu oleh kontraktor sebelum kami mulai membersihkan.",
      },
    ],
    seo: {
      title: "Jasa Cleaning Pasca Renovasi Bandung, Rp25.000/m²",
      description:
        "Cleaning pasca renovasi di Bandung Rp25.000/m²: debu semen dan sisa material dibersihkan. Rumah kosong Rp15.000/m², pindahan Rp18.000/m².",
      primaryQuery: "jasa cleaning pasca renovasi bandung",
    },
  },
  {
    id: "cleaning-kamar-mandi",
    path: "/jasa-cleaning/kamar-mandi",
    name: "Deep Cleaning Kamar Mandi",
    category: "specialized",
    status: "published",
    operational: true,
    minimumOrderCategory: "specialized",
    summary: "Kerak, jamur di nat, dan noda air di kamar mandi dibersihkan menyeluruh.",
    description: [
      "Kerak air, jamur di nat keramik, serta noda di kloset dan wastafel sering tidak hilang dengan sikat biasa. Deep cleaning kamar mandi membersihkan lantai, dinding, kloset, wastafel, shower, dan kaca.",
      "Harga mulai berlaku untuk kamar mandi ukuran umum. Untuk kondisi berat, seperti kerak tebal atau jamur yang luas, harganya dikonfirmasi admin setelah melihat foto.",
    ],
    prices: [
      { id: "kamar-mandi-standar", label: "Kamar mandi standar", model: "starting_at", amount: 150_000, approval: "approved" },
      { id: "kamar-mandi-berat", label: "Kamar mandi kondisi berat", model: "starting_at", amount: 250_000, approval: "approved" },
    ],
    inclusions: [
      "Lantai, dinding, dan nat keramik",
      "Kloset, wastafel, shower, dan keran",
      "Cermin dan kaca shower",
      "Alat dan bahan pembersih dibawa petugas",
    ],
    exclusions: [
      "Memperbaiki nat, keramik, atau saluran yang rusak",
      "Noda permanen pada keramik atau logam yang sudah berkarat",
    ],
    related: ["cleaning-dapur", "cleaning-rumah"],
    faqs: [
      {
        q: "Apakah kerak pasti hilang semua?",
        a: "Kerak dan noda air umumnya terangkat. Noda yang sudah merusak lapisan keramik atau logam mungkin hanya memudar. Petugas akan menyampaikan kondisinya sebelum mulai.",
      },
      {
        q: "Bisa digabung dengan cleaning lain?",
        a: "Bisa, misalnya dengan deep cleaning dapur atau cleaning rumah di kunjungan yang sama.",
      },
    ],
    seo: {
      title: "Jasa Deep Cleaning Kamar Mandi Bandung, Mulai Rp150.000",
      description:
        "Deep cleaning kamar mandi di Bandung: kerak air, jamur di nat, kloset, wastafel, dan kaca shower. Mulai Rp150.000 per kamar mandi.",
      primaryQuery: "jasa cleaning kamar mandi bandung",
    },
  },
  {
    id: "cleaning-dapur",
    path: "/jasa-cleaning/dapur",
    name: "Deep Cleaning Dapur",
    category: "specialized",
    status: "published",
    operational: true,
    minimumOrderCategory: "specialized",
    summary: "Lemak di kompor, dinding dapur, kitchen set, dan kulkas dibersihkan menyeluruh.",
    description: [
      "Lemak yang menempel di kompor, dinding, kitchen set, dan cooker hood makin sulit dibersihkan kalau dibiarkan. Deep cleaning dapur mengangkat lemak dan kerak dari permukaan-permukaan itu.",
      "Kitchen set dan kulkas bisa dipesan terpisah atau sekaligus. Harga mulai berlaku untuk ukuran umum. Dapur besar atau kondisi berat dikonfirmasi admin setelah melihat foto.",
    ],
    prices: [
      { id: "dapur", label: "Deep cleaning dapur", model: "starting_at", amount: 250_000, approval: "approved" },
      { id: "kitchen-set", label: "Kitchen set", model: "starting_at", amount: 200_000, approval: "approved", accessory: true },
      { id: "kulkas", label: "Kulkas", model: "starting_at", amount: 125_000, approval: "approved", accessory: true },
    ],
    inclusions: [
      "Kompor, dinding, meja dapur, dan bak cuci piring",
      "Bagian luar kitchen set dan cooker hood",
      "Bagian dalam kulkas (kalau dipesan)",
      "Alat dan bahan pembersih dibawa petugas",
    ],
    exclusions: [
      "Servis atau perbaikan alat dapur",
      "Bagian dalam mesin cooker hood dan kompor tanam",
      "Mencuci alat makan",
    ],
    related: ["cleaning-kamar-mandi"],
    faqs: [
      {
        q: "Apakah kulkas harus dikosongkan?",
        a: "Ya. Kosongkan dan matikan kulkas sebelum petugas datang supaya bagian dalamnya bisa dibersihkan.",
      },
      {
        q: "Berapa lama deep cleaning dapur?",
        a: "Tergantung ukuran dan kondisi dapur. Admin akan memberi perkiraan waktunya saat mengonfirmasi jadwal.",
      },
    ],
    seo: {
      title: "Jasa Deep Cleaning Dapur Bandung, Mulai Rp250.000",
      description:
        "Deep cleaning dapur di Bandung: lemak di kompor, dinding, kitchen set, dan kulkas. Mulai Rp250.000. Kitchen set dan kulkas bisa dipesan terpisah.",
      primaryQuery: "jasa cleaning dapur bandung",
    },
  },
  {
    id: "cuci-kursi",
    path: "/cuci-kursi",
    name: "Cuci Kursi",
    category: "furniture",
    status: "published",
    operational: true,
    minimumOrderCategory: "furniture",
    summary: "Kursi makan dan kursi kantor berbahan kain dicuci di tempat. Harga dihitung per kursi.",
    description: [
      "Dudukan dan sandaran kursi kain menyerap keringat, tumpahan makanan dan minuman, serta debu. Lama-lama warnanya kusam, muncul noda, dan baunya tidak sedap.",
      "Kursi dicuci di tempat dengan mesin ekstraksi yang sama dengan cuci sofa. Kain divakum, cairan pembersih disemprotkan ke serat, lalu kotoran dan airnya disedot kembali.",
      "Harga kursi makan berlaku untuk kursi dengan dudukan (dan sandaran) kain. Harga kursi kantor berlaku untuk kursi kerja dengan dudukan dan sandaran kain. Kantor, restoran, atau kafe dengan banyak kursi bisa meminta penawaran untuk bisnis.",
    ],
    prices: [
      // Owner-approved 2026-12-08 (D3); kursi makan revised Rp40.000 → Rp45.000 in the price list of the same day.
      { id: "kursi-makan", label: "Kursi makan", model: "per_unit", amount: 45_000, unit: "kursi", approval: "approved" },
      { id: "kursi-kantor", label: "Kursi kantor", model: "per_unit", amount: 50_000, unit: "kursi", approval: "approved" },
    ],
    inclusions: commonFurnitureInclusions,
    exclusions: commonFurnitureExclusions,
    related: ["cuci-sofa", "cuci-karpet"],
    faqs: [
      {
        q: "Bisa pesan cuci kursi saja?",
        a: "Bisa, selama total pesanan mencapai minimal pemesanan cuci furnitur Rp150.000 per kunjungan, misalnya 4 kursi makan. Kalau digabung dengan sofa, kasur, atau karpet, ada potongan 10%.",
      },
      {
        q: "Berapa lama kursi kering setelah dicuci?",
        a: "Tergantung bahan kain dan sirkulasi udara di ruangan. Tim akan memberi perkiraannya setelah selesai mencuci. Buka jendela atau nyalakan kipas supaya lebih cepat kering.",
      },
      {
        q: "Apakah kursi kulit atau kursi rotan bisa dicuci?",
        a: "Kursi kulit, kulit sintetis, dan rotan perlu penanganan yang berbeda. Kirim foto kursinya lewat WhatsApp supaya admin bisa memastikan cara dan harganya.",
      },
    ],
    seo: {
      title: "Jasa Cuci Kursi Makan dan Kantor Bandung, Mulai Rp45.000",
      description:
        "Cuci kursi makan dan kursi kantor panggilan di Bandung. Kursi dicuci di tempat dengan mesin ekstraksi, mulai Rp45.000 per kursi. Pesan lewat WhatsApp.",
      primaryQuery: "jasa cuci kursi bandung",
    },
  },
  {
    id: "cleaning-khusus-lain",
    path: "/jasa-cleaning/kaca-balkon",
    name: "Cleaning Kaca, Balkon, dan Area Laundry",
    category: "specialized",
    status: "published",
    operational: true,
    minimumOrderCategory: "specialized",
    summary: "Kaca jendela, balkon, area laundry, dan cuci gorden.",
    description: [
      "Untuk bagian rumah yang sering terlewat saat bersih-bersih rutin: kaca jendela dan pintu, balkon, area laundry, dan gorden. Vakum kasur tanpa cuci ada di layanan cuci kasur.",
      "Kaca dihitung per m² dan gorden per kg, sedangkan balkon dan area laundry memakai harga mulai untuk ukuran umum. Kirim foto lewat WhatsApp supaya admin bisa memastikan harganya.",
    ],
    prices: [
      { id: "kaca-m2", label: "Kaca", model: "per_m2", amount: 20_000, unit: "m²", approval: "approved", qtyDecimals: 1 },
      { id: "balkon", label: "Balkon", model: "starting_at", amount: 150_000, approval: "approved" },
      { id: "area-laundry", label: "Area laundry", model: "starting_at", amount: 125_000, approval: "approved" },
      { id: "gorden-kg", label: "Gorden", model: "per_kg", amount: 45_000, unit: "kg", approval: "approved", qtyDecimals: 1 },
    ],
    inclusions: [
      "Kaca bagian dalam dan luar yang bisa dijangkau dengan aman",
      "Alat dan bahan pembersih dibawa petugas",
    ],
    exclusions: [
      "Kaca di ketinggian yang memerlukan tali atau perancah",
      "Gorden yang menurut labelnya tidak boleh dicuci dengan air",
    ],
    related: ["cleaning-rumah"],
    faqs: [
      {
        q: "Bagaimana gorden ditimbang?",
        a: "Gorden ditimbang setelah dilepas, dan harga akhirnya mengikuti berat sebenarnya. Admin akan menjelaskan cara pengerjaannya saat konfirmasi.",
      },
    ],
    seo: {
      title: "Jasa Cleaning Kaca, Balkon, dan Cuci Gorden Bandung",
      description:
        "Cleaning kaca Rp20.000/m², balkon, area laundry, dan cuci gorden Rp45.000/kg di Bandung. Kirim foto lewat WhatsApp untuk cek harga.",
    },
  },
];
