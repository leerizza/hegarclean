import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { liveTransportPolicy, minimumOrderRules, paymentPolicy } from "@/config/rules";
import { site } from "@/config/site";
import { formatRupiah } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Syarat dan Ketentuan Layanan",
  description: "Syarat dan ketentuan pemesanan layanan Hegar Clean: harga, minimal pemesanan, biaya transport, pembayaran, jadwal, dan pembatalan.",
  path: "/syarat-ketentuan",
});

export default function TermsPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Syarat dan Ketentuan", path: "/syarat-ketentuan" }]} />
      <article className="container prose-hc max-w-3xl py-8 lg:py-12">
        <h1 className="mb-2 text-4xl">Syarat dan Ketentuan</h1>
        <p className="text-sm">Terakhir diperbarui: 9 Desember 2026</p>

        <h2>Pemesanan</h2>
        <ul>
          <li>Permintaan yang dikirim lewat website atau WhatsApp adalah permintaan pesanan, bukan reservasi. Pesanan terkonfirmasi setelah admin {site.name} mengonfirmasi jadwal dan harga secara tertulis.</li>
          <li>Perkiraan biaya di website dihitung dari harga per item yang berlaku. Harga akhir bisa berbeda kalau ukuran, jumlah, atau kondisi barang tidak sesuai dengan informasi awal. Perbedaannya disampaikan sebelum pekerjaan dimulai.</li>
        </ul>

        <h2>Minimal pemesanan</h2>
        <p>
          Minimal pemesanan cuci furnitur adalah {formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan dan per alamat, dihitung dari total layanan setelah potongan, di luar biaya transport. Pesanan di alamat atau kunjungan yang berbeda tidak bisa digabung untuk memenuhi minimal pemesanan.
        </p>

        <h2>Biaya transport</h2>
        <p>{liveTransportPolicy.customerNote} Biaya parkir atau tol, kalau ada, dikonfirmasi sebelum tim berangkat.</p>

        <h2>Pembayaran</h2>
        <p>{paymentPolicy.customerNote}</p>

        <h2>Hasil pengerjaan</h2>
        <p>
          Kami berusaha mengangkat kotoran dan noda sebersih mungkin. Noda permanen, warna yang luntur, dan kerusakan bahan yang sudah ada sebelumnya mungkin tidak bisa dihilangkan. Tim akan menyampaikan kondisi barang sebelum mulai bekerja.
        </p>

        <h2>Perubahan jadwal dan pembatalan</h2>
        <p>Kabari kami secepatnya lewat WhatsApp kalau ada perubahan jadwal atau pembatalan, supaya jadwalnya bisa dialihkan ke pelanggan lain.</p>

        <h2>Kontak</h2>
        <p>
          {site.email} · WhatsApp {site.phoneDisplay}
        </p>
      </article>
    </>
  );
}
