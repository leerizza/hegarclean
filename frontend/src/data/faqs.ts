import type { FaqItem } from "@/lib/types";
import { formatRupiah } from "@/lib/money";
import { minimumOrderRules, liveTransportPolicy } from "@/config/rules";

/**
 * General FAQ. Claims that could not be verified on the previous site
 * ("food-grade" chemicals, satisfaction guarantee) were removed pending owner
 * confirmation — see docs/AUDIT.md.
 */
export const generalFaqs: FaqItem[] = [
  {
    q: "Apakah tim datang ke rumah?",
    a: "Ya. Semua layanan dikerjakan di lokasi Anda — rumah, kos, apartemen atau kantor. Tim membawa mesin dan bahan pembersih sendiri; kami hanya perlu akses listrik dan air.",
  },
  {
    q: "Bagaimana cara memesan?",
    a: "Pilih layanan, cek estimasi harga di halaman Harga, lalu kirim detail pesanan lewat WhatsApp. Admin akan mengonfirmasi jadwal dan harga final. Pesanan baru dianggap terkonfirmasi setelah ada konfirmasi dari admin.",
  },
  {
    q: "Apakah ada minimum pemesanan?",
    a: `Ada. Minimum pemesanan cuci furnitur adalah ${formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan di satu alamat. Beberapa layanan bisa digabung untuk memenuhinya — misalnya sofa dan bantal sekaligus.`,
  },
  {
    q: "Apakah ada biaya transport?",
    a: liveTransportPolicy.customerNote,
  },
  {
    q: "Berapa lama sofa, kasur atau karpet kering?",
    a: "Umumnya 3–6 jam, tergantung bahan, ketebalan dan sirkulasi udara. Di cuaca dingin atau lembap bisa lebih lama. Buka jendela atau nyalakan kipas untuk mempercepat.",
  },
  {
    q: "Area mana saja yang dilayani?",
    a: "Kota Bandung, Cimahi, Lembang, Padalarang, Parongpong dan Bandung Barat. Untuk alamat di luar area tersebut, tanyakan dulu via WhatsApp.",
  },
  {
    q: "Apakah harga di website sudah final?",
    a: "Harga di website adalah harga resmi per item. Total akhir dikonfirmasi admin setelah melihat ukuran, kondisi dan lokasi — misalnya bila ada noda berat atau biaya transport.",
  },
];
