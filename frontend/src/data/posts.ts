/**
 * Blog articles. Every article starts as `draft` and is only published after
 * the owner has reviewed it for accuracy (master spec §16). Drafts are visible
 * only with NEXT_PUBLIC_PREVIEW_DRAFTS=true and are always noindex.
 */
export type Block = { type: "p"; text: string } | { type: "h2"; text: string } | { type: "ul"; items: string[] };

export interface Post {
  slug: string;
  title: string;
  description: string;
  status: "draft" | "published";
  author: string;
  category: string;
  tags: string[];
  publishedAt: string; // YYYY-MM-DD
  updatedAt: string;
  relatedServiceIds: string[];
  body: Block[];
}

export const posts: Post[] = [
  {
    slug: "kasur-lembap-musim-hujan",
    title: "Cara Mengatasi Kasur Lembap saat Musim Hujan",
    description: "Kenapa kasur cepat lembap dan berbau di musim hujan, cara mencegahnya di rumah, dan kapan sebaiknya dicuci.",
    status: "published",
    author: "Tim Hegar Clean",
    category: "Perawatan kasur",
    tags: ["kasur", "musim hujan", "bau apak"],
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
    relatedServiceIds: ["cuci-kasur"],
    body: [
      { type: "p", text: "Di Bandung, terutama di daerah utara seperti Lembang dan Parongpong, udara musim hujan bisa sangat lembap. Kasur menyerap uap air dari udara dan dari keringat setiap malam, sehingga lebih lama kering dan mudah berbau apak." },
      { type: "h2", text: "Tanda kasur terlalu lembap" },
      { type: "ul", items: ["Bau apak saat sprei dibuka", "Muncul bintik hitam atau kuning di permukaan atau samping kasur", "Kulit terasa gatal atau sering bersin setelah tidur", "Permukaan kasur terasa dingin dan agak basah"] },
      { type: "h2", text: "Yang bisa dilakukan di rumah" },
      { type: "ul", items: ["Buka sprei dan biarkan kasur terbuka 1–2 jam setiap pagi sebelum dirapikan.", "Beri jarak antara kasur dan dinding agar udara bisa mengalir.", "Gunakan pelindung kasur (mattress protector) yang bisa dicuci.", "Saat ada matahari, buka jendela kamar; hindari menjemur kasur pegas di bawah terik terlalu lama karena bisa merusak lapisan kain.", "Jangan menaruh kasur langsung di lantai keramik tanpa alas atau dipan."] },
      { type: "h2", text: "Kapan perlu dicuci?" },
      { type: "p", text: "Jika bau tetap ada setelah diangin-anginkan, atau sudah muncul noda dan bintik jamur, kotoran sudah masuk ke dalam lapisan kasur. Pencucian dengan mesin ekstraksi mengangkat kotoran dari dalam serat dan menyisakan air seminimal mungkin. Pilih hari yang tidak terlalu lembap dan nyalakan kipas setelah pencucian agar kasur lebih cepat kering." },
    ],
  },
  {
    slug: "kapan-sofa-perlu-dicuci",
    title: "Kapan Sofa Perlu Dicuci? Tanda-Tanda yang Sering Terlewat",
    description: "Tanda sofa sudah perlu dicuci, seberapa sering idealnya, dan perawatan sederhana agar sofa awet bersih.",
    status: "published",
    author: "Tim Hegar Clean",
    category: "Perawatan sofa",
    tags: ["sofa", "perawatan"],
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
    relatedServiceIds: ["cuci-sofa"],
    body: [
      { type: "p", text: "Sofa jarang terlihat kotor sampai kotorannya menumpuk. Debu, keringat dan remah makanan masuk ke serat kain dan busa secara perlahan, sehingga perubahan warnanya sering tidak disadari." },
      { type: "h2", text: "Tanda sofa perlu dicuci" },
      { type: "ul", items: ["Warna bagian dudukan dan sandaran kepala lebih gelap dari bagian lain", "Ada bau saat duduk atau saat ruangan tertutup", "Noda tumpahan yang tidak hilang dengan lap basah", "Bulu hewan peliharaan menempel dan sulit dibersihkan dengan vakum", "Anggota keluarga sering bersin saat duduk lama di sofa"] },
      { type: "h2", text: "Seberapa sering?" },
      { type: "p", text: "Untuk rumah tangga biasa, pencucian 6–12 bulan sekali umumnya cukup. Rumah dengan anak kecil, hewan peliharaan atau penghuni yang alergi debu sebaiknya lebih sering." },
      { type: "h2", text: "Perawatan di antara pencucian" },
      { type: "ul", items: ["Vakum sofa seminggu sekali, termasuk sela-sela dudukan.", "Bersihkan tumpahan segera dengan cara ditekan, bukan digosok.", "Hindari sinar matahari langsung terlalu lama agar warna kain tidak pudar.", "Gunakan sarung sofa bila sofa sering dipakai makan atau oleh hewan peliharaan."] },
    ],
  },
  {
    slug: "menghilangkan-bau-karpet",
    title: "Cara Menghilangkan Bau pada Karpet",
    description: "Penyebab karpet berbau, cara sederhana mengatasinya, dan kapan karpet perlu dicuci menyeluruh.",
    status: "published",
    author: "Tim Hegar Clean",
    category: "Perawatan karpet",
    tags: ["karpet", "bau"],
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
    relatedServiceIds: ["cuci-karpet"],
    body: [
      { type: "p", text: "Bau pada karpet biasanya berasal dari kelembapan yang terperangkap di dasar serat, tumpahan minuman, atau hewan peliharaan. Menyemprot pewangi hanya menutupi bau sementara." },
      { type: "h2", text: "Langkah awal di rumah" },
      { type: "ul", items: ["Vakum perlahan ke dua arah agar debu di dasar serat ikut terangkat.", "Taburkan soda kue tipis-tipis, diamkan beberapa jam, lalu vakum kembali.", "Untuk tumpahan baru, serap dengan kain kering sebanyak mungkin sebelum dibersihkan.", "Pastikan bagian bawah karpet dan lantai di bawahnya kering."] },
      { type: "h2", text: "Kapan perlu dicuci menyeluruh?" },
      { type: "p", text: "Jika bau kembali setelah beberapa hari, sumbernya ada di lapisan bawah serat yang tidak terjangkau vakum. Pencucian dengan mesin ekstraksi menyemprotkan cairan pembersih ke dalam serat lalu menyedotnya kembali bersama kotoran." },
    ],
  },
];

export const publishedPosts = () => posts.filter((p) => p.status === "published");
