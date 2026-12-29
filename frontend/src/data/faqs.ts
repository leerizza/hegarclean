import type { FaqItem } from "@/lib/types";
import { formatRupiah } from "@/lib/money";
import { minimumOrderRules, liveTransportPolicy, paymentPolicy } from "@/config/rules";

/**
 * General FAQ. Claims that could not be verified on the previous site
 * ("food-grade" chemicals, satisfaction guarantee) were removed pending owner
 * confirmation — see docs/AUDIT.md. The 3–5 hour drying time is the figure the
 * previous site published for sofa and carpet.
 */
export const generalFaqs: FaqItem[] = [
  {
    q: "Apakah tim datang ke rumah?",
    a: "Ya. Semua layanan dikerjakan di tempat: rumah, kos, apartemen, atau kantor. Tim membawa mesin dan bahan pembersih sendiri. Yang perlu disediakan hanya listrik dan air.",
  },
  {
    q: "Bagaimana cara memesan?",
    a: "Pilih layanan dan hitung perkiraan biayanya di halaman Harga, lalu kirim rinciannya lewat WhatsApp. Pesanan baru pasti setelah admin mengonfirmasi jadwal dan harga akhirnya.",
  },
  {
    q: "Apakah ada minimal pemesanan?",
    a: `Ada. Untuk cuci furnitur, minimal ${formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan di satu alamat. Beberapa layanan boleh digabung untuk memenuhinya, misalnya sofa dan bantal sekaligus.`,
  },
  {
    q: "Apakah ada biaya transport?",
    a: liveTransportPolicy.customerNote,
  },
  {
    q: "Berapa lama sofa dan karpet kering setelah dicuci?",
    a: "Biasanya 3–5 jam, tergantung bahan, ketebalan, dan sirkulasi udara. Di cuaca dingin atau lembap bisa lebih lama. Buka jendela atau nyalakan kipas supaya lebih cepat kering.",
  },
  {
    q: "Area mana saja yang dilayani?",
    a: "Seluruh Kota Bandung (termasuk Antapani, Arcamanik, Ujungberung, Cibiru, dan Buahbatu), Kabupaten Bandung (Cileunyi, Bojongsoang, Dayeuhkolot, Baleendah), Cimahi, Lembang, Parongpong (termasuk Sariwangi dan Ciwaruga), Padalarang, dan Bandung Barat. Untuk alamat di luar area itu, tanyakan dulu lewat WhatsApp.",
  },
  {
    q: "Bagaimana cara pembayarannya?",
    a: paymentPolicy.customerNote,
  },
  {
    q: "Apakah harga di website sudah pasti?",
    a: "Harga per item di website adalah harga resmi. Totalnya dikonfirmasi admin setelah tahu ukuran, kondisi, dan lokasi, misalnya kalau ada noda berat atau biaya transport.",
  },
];
