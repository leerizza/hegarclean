import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { site } from "@/config/site";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Kebijakan Privasi",
  description: "Bagaimana Hegar Clean mengumpulkan, memakai dan melindungi data pribadi pelanggan.",
  path: "/kebijakan-privasi",
});

const updated = "8 Desember 2026 (penyimpanan permintaan pesanan & penawaran)";

export default function PrivacyPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Kebijakan Privasi", path: "/kebijakan-privasi" }]} />
      <article className="container prose-hc max-w-3xl py-8 lg:py-12">
        <h1 className="mb-2 text-4xl font-bold">Kebijakan Privasi</h1>
        <p className="text-sm">Terakhir diperbarui: {updated}</p>

        <h2>Data yang kami terima</h2>
        <p>
          Saat Anda mengirim permintaan pesanan dari kalkulator estimasi, kami menyimpan layanan yang dipilih, estimasi harga, serta nama, nomor WhatsApp, area, alamat dan jadwal yang Anda isi (semua kolom data diri bersifat opsional). Saat Anda mengirim formulir permintaan penawaran bisnis, kami menyimpan nama perusahaan, nama PIC, nomor WhatsApp, email, lokasi properti dan kebutuhan yang Anda tuliskan.
        </p>
        <p>
          Untuk mencegah spam, kami menyimpan sidik acak (hash) dari alamat IP Anda — bukan alamat IP itu sendiri. Data disimpan di layanan database cloud (Supabase) yang hanya dapat diakses oleh server website dan tim {site.name}.
        </p>
        <p>
          Melalui WhatsApp, telepon atau e-mail kami dapat menerima: nama, nomor telepon, alamat lokasi pengerjaan, detail layanan, jadwal, foto barang yang akan dibersihkan, dan riwayat pembayaran.
        </p>

        <h2>Untuk apa data dipakai</h2>
        <ul>
          <li>Mengonfirmasi jadwal, harga dan lokasi pengerjaan.</li>
          <li>Mengirim tim ke alamat Anda dan menghubungi Anda terkait pesanan.</li>
          <li>Mencatat transaksi, pembayaran dan garansi layanan bila ada.</li>
          <li>Mengirim informasi atau penawaran hanya jika Anda menyetujuinya; Anda bisa berhenti kapan saja dengan membalas &quot;STOP&quot;.</li>
        </ul>

        <h2>Analitik</h2>
        <p>
          Jika diaktifkan, website memakai Google Analytics 4 untuk menghitung kunjungan dan klik tombol (misalnya klik WhatsApp). Kami tidak mengirim nama, nomor telepon, e-mail atau alamat ke layanan analitik. Parameter kampanye (utm_*) disimpan sementara di browser Anda selama sesi kunjungan.
        </p>

        <h2>Berbagi data</h2>
        <p>
          Kami tidak menjual data pribadi. Data hanya dibagikan kepada anggota tim yang mengerjakan pesanan Anda, atau bila diwajibkan oleh hukum.
        </p>

        <h2>Penyimpanan & hak Anda</h2>
        <p>
          Data pesanan disimpan selama diperlukan untuk layanan dan pencatatan keuangan. Anda dapat meminta salinan, perbaikan atau penghapusan data pribadi Anda dengan menghubungi kami, sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.
        </p>

        <h2>Kontak</h2>
        <p>
          {site.name} — {site.email} — WhatsApp {site.phoneDisplay}
        </p>
      </article>
    </>
  );
}
