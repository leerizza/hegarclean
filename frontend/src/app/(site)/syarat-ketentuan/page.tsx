import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { liveTransportPolicy, minimumOrderRules } from "@/config/rules";
import { site } from "@/config/site";
import { formatRupiah } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Syarat & Ketentuan Layanan",
  description: "Syarat dan ketentuan pemesanan layanan Hegar Clean: harga, minimum order, transport, jadwal dan pembatalan.",
  path: "/syarat-ketentuan",
});

export default function TermsPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Syarat & Ketentuan", path: "/syarat-ketentuan" }]} />
      <article className="container prose-hc max-w-3xl py-8 lg:py-12">
        <h1 className="mb-2 text-4xl font-bold">Syarat & Ketentuan</h1>
        <p className="text-sm">Terakhir diperbarui: 8 Desember 2026</p>

        <h2>Pemesanan</h2>
        <ul>
          <li>Permintaan yang dikirim lewat website atau WhatsApp adalah permintaan pesanan, bukan reservasi. Pesanan terkonfirmasi setelah admin {site.name} mengonfirmasi jadwal dan harga secara tertulis.</li>
          <li>Estimasi di website dihitung dari harga per item yang berlaku. Harga final dapat berbeda bila ukuran, jumlah atau kondisi barang berbeda dari informasi awal; perbedaan disampaikan sebelum pekerjaan dimulai.</li>
        </ul>

        <h2>Minimum pemesanan</h2>
        <p>
          Minimum pemesanan cuci furnitur adalah {formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan dan per alamat, dihitung dari total layanan setelah diskon, tidak termasuk transport. Pesanan di alamat atau kunjungan berbeda tidak dapat digabung untuk memenuhi minimum.
        </p>

        <h2>Transport</h2>
        <p>{liveTransportPolicy.customerNote} Biaya parkir atau tol, bila diperlukan, dikonfirmasi sebelum keberangkatan.</p>

        <h2>Hasil pengerjaan</h2>
        <p>
          Kami berupaya mengangkat kotoran dan noda semaksimal mungkin. Noda permanen, luntur warna, dan kerusakan bahan yang sudah ada sebelumnya mungkin tidak dapat dihilangkan; tim akan menyampaikan kondisi barang sebelum mulai bekerja.
        </p>

        <h2>Perubahan jadwal & pembatalan</h2>
        <p>Mohon kabari perubahan jadwal atau pembatalan secepatnya melalui WhatsApp agar slot dapat dialihkan ke pelanggan lain.</p>

        <h2>Kontak</h2>
        <p>
          {site.email} — WhatsApp {site.phoneDisplay}
        </p>
      </article>
    </>
  );
}
