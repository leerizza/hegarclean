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
import type { Service, ServiceCategory } from "@/lib/types";

export const categories: ServiceCategory[] = [
  { id: "furniture", name: "Cuci Furnitur", description: "Sofa, kasur, karpet dan kursi dicuci langsung di lokasi Anda." },
  { id: "vehicle", name: "Cuci Interior Kendaraan", description: "Jok mobil bersih dan segar tanpa perlu ke bengkel." },
  { id: "residential", name: "Cleaning Rumah, Kos & Apartemen", description: "General cleaning dan deep cleaning hunian." },
  { id: "specialized", name: "Cleaning Khusus", description: "Kamar mandi, dapur, kaca dan area khusus lainnya." },
  { id: "commercial", name: "Cleaning Komersial", description: "Kantor, hotel, guest house, kos dan properti sewa." },
  { id: "recurring", name: "Cleaning Berkala", description: "Jadwal rutin mingguan atau bulanan." },
];

const commonFurnitureInclusions = [
  "Vakum debu dan tungau sebelum pencucian",
  "Pencucian dengan mesin ekstraksi (semprot dan sedot kotoran)",
  "Penanganan noda ringan",
  "Peralatan dan bahan pembersih dibawa tim",
];

const commonFurnitureExclusions = [
  "Noda permanen, luntur warna atau kerusakan bahan yang sudah ada",
  "Perbaikan jahitan, busa atau rangka",
  "Pemindahan furnitur berat antar lantai",
];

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
    summary: "Cuci sofa panggilan: debu, noda ringan dan bau diangkat langsung di rumah Anda.",
    description: [
      "Sofa menyerap keringat, debu, remah makanan dan bulu hewan setiap hari. Kotoran ini masuk ke serat kain dan busa, sehingga tidak cukup hanya disikat atau divakum di permukaan.",
      "Tim Hegar Clean datang ke lokasi Anda dengan mesin ekstraksi: cairan pembersih disemprotkan ke serat, lalu kotoran dan airnya disedot kembali. Sofa tidak perlu dibawa keluar rumah, dan sisa air dibuat seminimal mungkin agar lebih cepat kering.",
      "Harga dihitung per dudukan untuk sofa biasa, dan per unit untuk sofa L dan sofabed. Ukuran jumbo berlaku untuk dudukan yang lebih lebar atau dalam dari ukuran umum.",
    ],
    image: { src: "/images/living-room-1080.webp", alt: "Ruang tamu terang dengan sofa putih dan karpet abu-abu" },
    prices: [
      { id: "sofa-standard", label: "Sofa standar", model: "per_unit", amount: 95_000, unit: "dudukan", approval: "approved" },
      { id: "sofa-jumbo", label: "Sofa jumbo", model: "per_unit", amount: 110_000, unit: "dudukan", approval: "approved" },
      { id: "sofa-l-standard", label: "Sofa L standar", model: "per_unit", amount: 375_000, unit: "unit", approval: "approved" },
      { id: "sofa-l-jumbo", label: "Sofa L jumbo", model: "per_unit", amount: 450_000, unit: "unit", approval: "approved" },
      { id: "sofabed-standard", label: "Sofabed standar", model: "per_unit", amount: 315_000, unit: "unit", approval: "approved" },
      { id: "sofabed-jumbo", label: "Sofabed jumbo", model: "per_unit", amount: 420_000, unit: "unit", approval: "approved" },
      // Master spec §5 prices — rejected by the owner on 2026-12-08 (existing prices stay).
      { id: "sofa-kain", label: "Sofa kain", model: "per_unit", amount: 75_000, unit: "dudukan", approval: "rejected" },
      { id: "sofa-kulit", label: "Sofa kulit", model: "per_unit", amount: 100_000, unit: "dudukan", approval: "rejected" },
    ],
    estimatedDuration: "± 30–45 menit untuk sofa 3 dudukan",
    inclusions: commonFurnitureInclusions,
    exclusions: commonFurnitureExclusions,
    related: ["cuci-kasur", "cuci-karpet", "cuci-kursi"],
    faqs: [
      {
        q: "Berapa lama sofa kering setelah dicuci?",
        a: "Umumnya 3–5 jam, tergantung bahan, ketebalan busa dan sirkulasi udara ruangan. Buka jendela atau nyalakan kipas agar lebih cepat kering.",
      },
      {
        q: "Apakah sofa kulit bisa dicuci?",
        a: "Bisa, tetapi penanganannya berbeda dari sofa kain. Kirim foto sofa Anda via WhatsApp agar admin bisa memastikan metode dan harganya.",
      },
      {
        q: "Apakah semua noda pasti hilang?",
        a: "Noda ringan biasanya terangkat. Noda lama, tinta, atau noda yang sudah merusak warna kain mungkin hanya memudar. Tim akan menyampaikan kondisinya sebelum mulai bekerja.",
      },
    ],
    seo: {
      title: "Jasa Cuci Sofa Panggilan Bandung — Mulai Rp95.000/Dudukan",
      description:
        "Cuci sofa panggilan di Bandung, Cimahi & Lembang. Mesin ekstraksi, dikerjakan di rumah Anda. Harga mulai Rp95.000 per dudukan. Pesan via WhatsApp.",
      primaryQuery: "jasa cuci sofa bandung",
    },
  },
  {
    id: "cuci-kasur",
    path: "/cuci-kasur",
    name: "Cuci Kasur & Spring Bed",
    category: "furniture",
    status: "published",
    operational: true,
    minimumOrderCategory: "furniture",
    summary: "Cuci kasur dan spring bed di tempat: tungau, debu dan noda diangkat tanpa membawa kasur keluar.",
    description: [
      "Kasur menyimpan sel kulit mati, keringat dan tungau debu yang tidak terlihat. Bagi penderita alergi atau keluarga dengan anak kecil, kasur yang jarang dibersihkan bisa memicu bersin dan gatal.",
      "Kami memvakum permukaan kasur untuk mengangkat debu dan tungau, lalu mencuci dengan mesin ekstraksi. Kasur tidak perlu diangkat keluar kamar, dan Anda bisa memakainya lagi setelah kering.",
      "Harga mengikuti ukuran kasur. Bantal dan guling bisa ditambahkan pada kunjungan yang sama.",
    ],
    prices: [
      { id: "kasur-100", label: "Kasur 100×200", model: "per_unit", amount: 235_000, unit: "kasur", approval: "approved" },
      { id: "kasur-120", label: "Kasur 120×200", model: "per_unit", amount: 255_000, unit: "kasur", approval: "approved" },
      { id: "kasur-140", label: "Kasur 140×200", model: "per_unit", amount: 275_000, unit: "kasur", approval: "approved" },
      { id: "kasur-160", label: "Kasur 160×200", model: "per_unit", amount: 295_000, unit: "kasur", approval: "approved" },
      { id: "kasur-180", label: "Kasur 180×200", model: "per_unit", amount: 315_000, unit: "kasur", approval: "approved" },
      { id: "kasur-200", label: "Kasur 200×200", model: "per_unit", amount: 335_000, unit: "kasur", approval: "approved" },
      { id: "bantal", label: "Bantal", model: "per_unit", amount: 19_000, unit: "buah", approval: "approved" },
      { id: "guling", label: "Guling", model: "per_unit", amount: 24_000, unit: "buah", approval: "approved" },
      // Master spec §5 prices — rejected by the owner on 2026-12-08 (existing prices stay).
      { id: "kasur-single", label: "Kasur single", model: "per_unit", amount: 125_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-double", label: "Kasur double", model: "per_unit", amount: 150_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-queen", label: "Kasur queen", model: "per_unit", amount: 175_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-king", label: "Kasur king", model: "per_unit", amount: 200_000, unit: "kasur", approval: "rejected" },
      { id: "kasur-super-king", label: "Kasur super king", model: "per_unit", amount: 250_000, unit: "kasur", approval: "rejected" },
      { id: "headboard", label: "Headboard", model: "per_unit", amount: 100_000, unit: "unit", approval: "proposed" },
    ],
    estimatedDuration: "± 30–60 menit per kasur",
    inclusions: commonFurnitureInclusions,
    exclusions: commonFurnitureExclusions,
    related: ["cuci-sofa", "cuci-karpet"],
    faqs: [
      {
        q: "Berapa lama kasur bisa dipakai lagi?",
        a: "Rata-rata 4–6 jam setelah pencucian, tergantung ketebalan kasur dan kelembapan ruangan. Di daerah dingin seperti Lembang bisa lebih lama.",
      },
      {
        q: "Bagaimana kalau saya tidak tahu ukuran kasur?",
        a: "Ukur panjang dan lebar kasur, atau kirim fotonya via WhatsApp. Admin akan membantu menentukan harganya.",
      },
      {
        q: "Apakah bisa sekaligus cuci bantal dan guling?",
        a: "Bisa. Bantal Rp19.000 dan guling Rp24.000 per buah, dikerjakan pada kunjungan yang sama.",
      },
    ],
    seo: {
      title: "Jasa Cuci Kasur & Spring Bed Bandung — Mulai Rp235.000",
      description:
        "Cuci kasur dan spring bed panggilan di Bandung dan sekitarnya. Vakum tungau + ekstraksi, dikerjakan di kamar Anda. Mulai Rp235.000. Pesan via WhatsApp.",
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
    summary: "Cuci karpet di lokasi dengan mesin ekstraksi. Harga per meter, transparan sebelum dikerjakan.",
    description: [
      "Karpet menahan pasir, debu dan bau dari alas kaki dan hewan peliharaan. Kotoran yang turun ke dasar serat membuat warna karpet kusam dan memicu bau apak, terutama di musim hujan.",
      "Karpet divakum terlebih dulu, lalu dicuci dengan mesin ekstraksi di lokasi Anda. Harga dihitung per meter karpet; ukur panjang karpet atau kirim fotonya agar estimasi lebih tepat.",
    ],
    image: { src: "/images/living-room-1080.webp", alt: "Ruang tamu dengan karpet abu-abu di bawah meja kaca" },
    prices: [
      { id: "karpet-meter", label: "Karpet", model: "per_meter", amount: 30_000, unit: "meter", approval: "approved", qtyDecimals: 1 },
      // Master spec §5 per-m² prices — rejected by the owner on 2026-12-08 (per-meter price stays).
      { id: "karpet-standar-m2", label: "Karpet standar", model: "per_m2", amount: 60_000, unit: "m²", approval: "rejected", qtyDecimals: 1 },
      { id: "karpet-tebal-m2", label: "Karpet tebal", model: "per_m2", amount: 75_000, unit: "m²", approval: "rejected", qtyDecimals: 1 },
      { id: "karpet-premium-m2", label: "Karpet premium", model: "per_m2", amount: 90_000, unit: "m²", approval: "rejected", qtyDecimals: 1 },
    ],
    estimatedDuration: "Tergantung luas karpet",
    inclusions: commonFurnitureInclusions,
    exclusions: [...commonFurnitureExclusions, "Karpet berbahan sutra atau antik (perlu konsultasi)"],
    related: ["cuci-sofa", "cuci-kasur"],
    faqs: [
      {
        q: "Bagaimana cara menghitung harga cuci karpet?",
        a: "Harga Rp30.000 per meter. Ukur panjang karpet dalam meter, lalu kirim ukuran dan foto karpet via WhatsApp untuk konfirmasi.",
      },
      {
        q: "Apakah karpet dibawa ke workshop?",
        a: "Tidak. Karpet dicuci di lokasi Anda dengan mesin ekstraksi.",
      },
    ],
    seo: {
      title: "Jasa Cuci Karpet Panggilan Bandung — Rp30.000/Meter",
      description:
        "Cuci karpet di rumah atau kantor Anda di Bandung, Cimahi & Lembang. Vakum + ekstraksi, harga Rp30.000 per meter. Konsultasi gratis via WhatsApp.",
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
    summary: "Cuci jok mobil di rumah Anda: noda, debu dan bau kabin diangkat per jok.",
    description: [
      "Jok mobil sering terkena tumpahan minuman, remah makanan dan keringat, sementara kabin yang tertutup membuat bau mudah menempel.",
      "Tim kami membersihkan jok kain langsung di garasi atau halaman Anda dengan vakum dan mesin ekstraksi. Harga dihitung per jok.",
    ],
    prices: [{ id: "jok-mobil", label: "Jok mobil", model: "per_unit", amount: 80_000, unit: "jok", approval: "approved" }],
    estimatedDuration: "± 1–2 jam untuk satu mobil",
    inclusions: ["Vakum jok dan sela-sela jok", "Pencucian jok dengan mesin ekstraksi", "Penanganan noda ringan"],
    exclusions: ["Plafon, dashboard dan karpet dasar mobil (tanyakan admin)", "Jok kulit yang retak atau mengelupas"],
    related: ["cuci-sofa", "cuci-karpet"],
    faqs: [
      {
        q: "Berapa jok yang dihitung untuk satu mobil?",
        a: "Setiap kursi dihitung satu jok. Bangku baris belakang yang menyatu biasanya dihitung sesuai jumlah dudukannya — admin akan mengonfirmasi lewat WhatsApp.",
      },
    ],
    seo: {
      title: "Jasa Cuci Jok Mobil Panggilan Bandung — Rp80.000/Jok",
      description:
        "Cuci jok mobil di rumah Anda di Bandung dan sekitarnya. Vakum + ekstraksi, Rp80.000 per jok. Pesan mudah via WhatsApp.",
      primaryQuery: "cuci jok mobil bandung",
    },
  },

  /* ------------------------------------------------------------------------ */
  /* Draft — master spec §4/§5. Not public until owner confirms operations    */
  /* and approves prices. Visible only with NEXT_PUBLIC_PREVIEW_DRAFTS=true.  */
  /* ------------------------------------------------------------------------ */
  {
    id: "cleaning-rumah",
    path: "/jasa-cleaning/rumah",
    name: "Cleaning Rumah",
    category: "residential",
    status: "draft",
    operational: false,
    minimumOrderCategory: "general_rumah",
    summary: "General cleaning dan deep cleaning rumah dengan tarif per jam atau per tipe rumah.",
    description: [
      "General cleaning untuk perawatan rutin: menyapu, mengepel, membersihkan debu, kamar mandi dan dapur ringan. Durasi minimal 2 jam dengan 1 petugas, sudah termasuk alat dan bahan standar.",
      "Deep cleaning untuk rumah yang lama tidak dibersihkan menyeluruh, harga mulai dari tipe rumah.",
    ],
    prices: [
      { id: "rumah-2j", label: "Cleaning rumah 2 jam", model: "fixed", amount: 150_000, approval: "proposed", hours: 2, workers: 1 },
      { id: "rumah-3j", label: "Cleaning rumah 3 jam", model: "fixed", amount: 200_000, approval: "proposed", hours: 3, workers: 1 },
      { id: "rumah-4j", label: "Cleaning rumah 4 jam", model: "fixed", amount: 250_000, approval: "proposed", hours: 4, workers: 1 },
      { id: "rumah-6j", label: "Cleaning rumah 6 jam", model: "fixed", amount: 350_000, approval: "proposed", hours: 6, workers: 1 },
      { id: "rumah-8j", label: "Cleaning rumah 8 jam", model: "fixed", amount: 450_000, approval: "proposed", hours: 8, workers: 1 },
      {
        id: "tambah-1j",
        label: "Tambahan 1 jam",
        model: "per_hour",
        amount: 65_000,
        unit: "jam",
        approval: "proposed",
        hours: 1,
        addOnOf: ["rumah-2j", "rumah-3j", "rumah-4j", "rumah-6j", "rumah-8j", "kos-2j", "apartemen-2j"],
      },
      { id: "deep-rumah-36", label: "Deep cleaning rumah tipe 36", model: "starting_at", amount: 600_000, approval: "proposed" },
      { id: "deep-rumah-45", label: "Deep cleaning rumah tipe 45", model: "starting_at", amount: 750_000, approval: "proposed" },
      { id: "deep-rumah-60", label: "Deep cleaning rumah tipe 60", model: "starting_at", amount: 950_000, approval: "proposed" },
      { id: "deep-rumah-90", label: "Deep cleaning rumah tipe 90", model: "starting_at", amount: 1_350_000, approval: "proposed" },
      { id: "deep-rumah-120", label: "Deep cleaning rumah tipe 120", model: "starting_at", amount: 1_750_000, approval: "proposed" },
    ],
    workers: 1,
    estimatedDuration: "Minimal 2 jam",
    inclusions: ["1 petugas", "Peralatan dan bahan pembersih standar"],
    exclusions: ["Cleaning 1 jam tanpa paket utama"],
    related: ["cleaning-kos", "cleaning-kamar-mandi", "cuci-sofa"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Rumah Bandung — General & Deep Cleaning",
      description: "Jasa bersih rumah panggilan di Bandung. General cleaning mulai 2 jam dan deep cleaning per tipe rumah.",
      primaryQuery: "jasa cleaning rumah bandung",
    },
  },
  {
    id: "cleaning-kos",
    path: "/jasa-cleaning/kosan",
    name: "Cleaning Kamar Kos",
    category: "residential",
    status: "draft",
    operational: false,
    minimumOrderCategory: "general_kos",
    summary: "Bersih kamar kos 2 jam atau deep cleaning sebelum dan sesudah pindah.",
    description: ["General cleaning kamar kos 2 jam dengan 1 petugas, atau deep cleaning untuk kamar yang akan ditempati atau ditinggalkan."],
    prices: [
      { id: "kos-2j", label: "Cleaning kos 2 jam", model: "fixed", amount: 135_000, approval: "proposed", hours: 2, workers: 1 },
      { id: "deep-kos", label: "Deep cleaning kamar kos", model: "starting_at", amount: 225_000, approval: "proposed" },
    ],
    workers: 1,
    inclusions: ["1 petugas", "Peralatan dan bahan pembersih standar"],
    exclusions: [],
    related: ["cuci-kasur", "cleaning-rumah"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Kamar Kos Bandung",
      description: "Jasa bersih kamar kos di Bandung, mulai dari cleaning 2 jam hingga deep cleaning.",
      primaryQuery: "jasa cleaning kos bandung",
    },
  },
  {
    id: "cleaning-apartemen",
    path: "/jasa-cleaning/apartemen",
    name: "Cleaning Apartemen",
    category: "residential",
    status: "draft",
    operational: false,
    minimumOrderCategory: "general_apartemen",
    summary: "General dan deep cleaning unit apartemen studio hingga 2 BR.",
    description: ["Cleaning unit apartemen dengan memperhatikan aturan pengelola gedung."],
    prices: [
      { id: "apartemen-2j", label: "Cleaning apartemen 2 jam", model: "fixed", amount: 150_000, approval: "proposed", hours: 2, workers: 1 },
      { id: "deep-studio", label: "Deep cleaning apartemen studio", model: "starting_at", amount: 325_000, approval: "proposed" },
      { id: "deep-1br", label: "Deep cleaning apartemen 1 BR", model: "starting_at", amount: 450_000, approval: "proposed" },
      { id: "deep-2br", label: "Deep cleaning apartemen 2 BR", model: "starting_at", amount: 600_000, approval: "proposed" },
    ],
    inclusions: ["Peralatan dan bahan pembersih standar"],
    exclusions: [],
    related: ["cuci-sofa", "cuci-kasur"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Apartemen Bandung",
      description: "Jasa cleaning apartemen di Bandung untuk unit studio, 1 BR dan 2 BR.",
      primaryQuery: "jasa cleaning apartemen bandung",
    },
  },
  {
    id: "cleaning-pasca-renovasi",
    path: "/jasa-cleaning/pasca-renovasi",
    name: "Cleaning Pasca Renovasi & Pindahan",
    category: "residential",
    status: "draft",
    operational: false,
    minimumOrderCategory: "deep_cleaning",
    summary: "Bersihkan debu semen, cat dan sisa material setelah renovasi, atau rumah kosong sebelum/sesudah pindahan.",
    description: ["Harga per m² luas bangunan; survei atau foto diperlukan untuk konfirmasi."],
    prices: [
      { id: "pasca-renovasi-m2", label: "Pasca renovasi", model: "per_m2", amount: 25_000, unit: "m²", approval: "proposed", minQty: 1 },
      { id: "rumah-kosong-m2", label: "Rumah kosong", model: "per_m2", amount: 15_000, unit: "m²", approval: "proposed", minQty: 1 },
      { id: "pindahan-m2", label: "Cleaning pindahan", model: "per_m2", amount: 18_000, unit: "m²", approval: "proposed", minQty: 1 },
    ],
    inclusions: [],
    exclusions: ["Pembuangan puing dan material bangunan"],
    related: ["cleaning-rumah"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Pasca Renovasi Bandung",
      description: "Jasa bersih rumah setelah renovasi dan pindahan di Bandung, dihitung per m².",
      primaryQuery: "jasa cleaning pasca renovasi bandung",
    },
  },
  {
    id: "cleaning-kamar-mandi",
    path: "/jasa-cleaning/kamar-mandi",
    name: "Deep Cleaning Kamar Mandi",
    category: "specialized",
    status: "draft",
    operational: false,
    minimumOrderCategory: "specialized",
    summary: "Kerak, jamur nat dan noda air di kamar mandi dibersihkan menyeluruh.",
    description: ["Deep cleaning kamar mandi untuk kerak kloset, wastafel, dinding dan lantai."],
    prices: [
      { id: "kamar-mandi-standar", label: "Kamar mandi standar", model: "starting_at", amount: 150_000, approval: "proposed" },
      { id: "kamar-mandi-berat", label: "Kamar mandi kondisi berat", model: "starting_at", amount: 250_000, approval: "proposed" },
    ],
    inclusions: [],
    exclusions: [],
    related: ["cleaning-dapur", "cleaning-rumah"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Kamar Mandi Bandung",
      description: "Deep cleaning kamar mandi di Bandung: kerak, jamur nat dan noda air.",
      primaryQuery: "jasa cleaning kamar mandi bandung",
    },
  },
  {
    id: "cleaning-dapur",
    path: "/jasa-cleaning/dapur",
    name: "Deep Cleaning Dapur",
    category: "specialized",
    status: "draft",
    operational: false,
    minimumOrderCategory: "specialized",
    summary: "Lemak, kerak kompor, kitchen set dan kulkas dibersihkan menyeluruh.",
    description: ["Deep cleaning dapur, kitchen set dan kulkas."],
    prices: [
      { id: "dapur", label: "Deep cleaning dapur", model: "starting_at", amount: 250_000, approval: "proposed" },
      { id: "kitchen-set", label: "Kitchen set", model: "starting_at", amount: 200_000, approval: "proposed" },
      { id: "kulkas", label: "Kulkas", model: "starting_at", amount: 125_000, approval: "proposed" },
    ],
    inclusions: [],
    exclusions: [],
    related: ["cleaning-kamar-mandi"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Dapur Bandung",
      description: "Deep cleaning dapur, kitchen set dan kulkas di Bandung.",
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
    summary: "Cuci kursi makan dan kursi kantor berbahan kain, dikerjakan langsung di lokasi Anda.",
    description: [
      "Dudukan dan sandaran kursi kain menyerap keringat, tumpahan makanan dan minuman, serta debu setiap hari. Lama-lama warnanya kusam, muncul noda, dan baunya tidak sedap.",
      "Tim Hegar Clean mencuci kursi di tempat dengan mesin ekstraksi yang sama seperti cuci sofa: kain divakum, cairan pembersih disemprotkan ke serat, lalu kotoran dan airnya disedot kembali. Kursi tidak perlu dibawa keluar.",
      "Harga dihitung per kursi: kursi makan untuk kursi dengan dudukan (dan sandaran) kain, kursi kantor untuk kursi kerja dengan dudukan dan sandaran kain. Untuk kantor, restoran atau kafe dengan banyak kursi, ajukan penawaran korporat.",
    ],
    prices: [
      // Owner-approved 2026-12-08 (D3).
      { id: "kursi-makan", label: "Kursi makan", model: "per_unit", amount: 40_000, unit: "kursi", approval: "approved" },
      { id: "kursi-kantor", label: "Kursi kantor", model: "per_unit", amount: 50_000, unit: "kursi", approval: "approved" },
    ],
    estimatedDuration: "± 10–15 menit per kursi",
    inclusions: commonFurnitureInclusions,
    exclusions: commonFurnitureExclusions,
    related: ["cuci-sofa", "cuci-karpet"],
    faqs: [
      {
        q: "Apakah bisa pesan cuci kursi saja?",
        a: "Bisa, selama total pesanan mencapai minimum pemesanan cuci furnitur Rp150.000 per kunjungan, misalnya 4 kursi makan. Digabung dengan sofa, kasur atau karpet, Anda juga dapat hemat combo 10%.",
      },
      {
        q: "Berapa lama kursi kering setelah dicuci?",
        a: "Umumnya 2–4 jam, tergantung bahan dan sirkulasi udara ruangan.",
      },
      {
        q: "Apakah kursi kulit atau kursi rotan bisa dicuci?",
        a: "Kursi kulit, kulit sintetis dan rotan memerlukan penanganan berbeda. Kirim foto kursinya via WhatsApp agar admin bisa memastikan metode dan harganya.",
      },
    ],
    seo: {
      title: "Jasa Cuci Kursi Bandung — Kursi Makan & Kantor Mulai Rp40.000",
      description:
        "Cuci kursi makan dan kursi kantor panggilan di Bandung. Mesin ekstraksi, dikerjakan di lokasi Anda. Mulai Rp40.000 per kursi. Pesan via WhatsApp.",
      primaryQuery: "jasa cuci kursi bandung",
    },
  },
  {
    id: "cleaning-khusus-lain",
    path: "/jasa-cleaning/kaca-balkon",
    name: "Cleaning Kaca, Balkon & Area Laundry",
    category: "specialized",
    status: "draft",
    operational: false,
    minimumOrderCategory: "specialized",
    summary: "Kaca, balkon, area laundry, gorden dan vakum tungau.",
    description: ["Layanan cleaning khusus untuk area tertentu di rumah."],
    prices: [
      { id: "kaca-m2", label: "Kaca", model: "per_m2", amount: 20_000, unit: "m²", approval: "proposed", qtyDecimals: 1 },
      { id: "balkon", label: "Balkon", model: "starting_at", amount: 150_000, approval: "proposed" },
      { id: "area-laundry", label: "Area laundry", model: "starting_at", amount: 125_000, approval: "proposed" },
      { id: "gorden-kg", label: "Gorden", model: "per_kg", amount: 45_000, unit: "kg", approval: "proposed", qtyDecimals: 1 },
      { id: "vacuum-tungau", label: "Vacuum tungau", model: "fixed", amount: 100_000, approval: "proposed" },
    ],
    inclusions: [],
    exclusions: [],
    related: ["cleaning-rumah"],
    faqs: [],
    seo: {
      title: "Jasa Cleaning Kaca & Balkon Bandung",
      description: "Cleaning kaca, balkon, area laundry, cuci gorden dan vakum tungau di Bandung.",
    },
  },
];
