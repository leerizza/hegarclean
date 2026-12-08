import Link from "next/link";
import { Building2, CalendarClock, ClipboardList, FileText } from "lucide-react";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqList } from "@/components/sections/FaqList";
import { ServiceGrid } from "@/components/sections/ServiceCard";
import { JsonLd } from "@/components/site/JsonLd";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { minimumOrderRules } from "@/config/rules";
import { publicServices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { buildMetadata, faqSchema } from "@/lib/seo";
import type { FaqItem } from "@/lib/types";
import { templates } from "@/lib/whatsapp";

export const metadata = buildMetadata({
  title: "Jasa Cuci Kasur & Sofa untuk Hotel, Kos & Kantor Bandung",
  description:
    "Cuci kasur, sofa, karpet dan kursi dalam jumlah banyak untuk hotel, guest house, kos, villa dan kantor di Bandung. Minta penawaran tertulis sesuai jumlah unit.",
  path: "/corporate-cleaning",
});

const segments = ["Hotel & guest house", "Kos & apartemen", "Villa & Airbnb", "Kantor & coworking", "Restoran & kafe", "Pengelola properti"];

const steps = [
  { icon: ClipboardList, title: "Kirim kebutuhan", text: "Jenis properti, jumlah unit dan jadwal yang diinginkan lewat formulir atau WhatsApp." },
  { icon: Building2, title: "Survei bila perlu", text: "Untuk jumlah besar atau kondisi khusus, tim melihat lokasi atau foto terlebih dulu." },
  { icon: FileText, title: "Penawaran tertulis", text: "Harga per unit sesuai volume, jadwal pengerjaan dan jumlah tim." },
  { icon: CalendarClock, title: "Jadwal fleksibel", text: "Pengerjaan bisa diatur saat okupansi rendah agar operasional tidak terganggu." },
];

const faqs: FaqItem[] = [
  {
    q: "Apakah ada harga khusus untuk jumlah banyak?",
    a: "Ya. Harga untuk pesanan volume dihitung per proyek berdasarkan jumlah unit, kondisi dan lokasi, lalu dikirim sebagai penawaran tertulis.",
  },
  {
    q: "Berapa minimum pemesanan untuk bisnis?",
    a: `Pesanan korporat minimal ${formatRupiah(minimumOrderRules.corporate.amount)} per kunjungan.`,
  },
  {
    q: "Bisakah dijadwalkan rutin?",
    a: "Bisa. Sampaikan frekuensi yang diinginkan (mingguan, bulanan) saat meminta penawaran; jadwal dan harga rutin disepakati di penawaran.",
  },
];

export default function CorporatePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Untuk Bisnis", path: "/corporate-cleaning" }]} />
      <section className="container py-8 lg:py-12">
        <p className="eyebrow mb-3">Untuk bisnis</p>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Cuci Kasur, Sofa & Karpet untuk Hotel, Kos dan Kantor</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-muted">
          Dikerjakan di lokasi Anda, dalam jumlah banyak, dengan jadwal yang menyesuaikan operasional. Harga volume diberikan lewat penawaran tertulis.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/request-quotation" className="btn-primary h-12 px-7 text-base">
            Minta penawaran
          </Link>
          <WhatsAppLink placement="corporate_hero" message={templates.corporate()} className="btn-wa h-12 px-7 text-base">
            <WhatsAppIcon /> Tanya via WhatsApp
          </WhatsAppLink>
        </div>
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Jenis bisnis yang dilayani">
          {segments.map((s) => (
            <li key={s} className="rounded-full border border-slate-200 px-4 py-2 text-sm text-ink-muted">
              {s}
            </li>
          ))}
        </ul>
      </section>

      <section className="section bg-slate-50" aria-labelledby="alur">
        <div className="container">
          <h2 id="alur" className="mb-8 text-3xl font-bold">
            Alur kerja sama
          </h2>
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.title} className="card">
                <s.icon className="h-6 w-6 text-brand" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="layanan-bisnis">
        <div className="container">
          <h2 id="layanan-bisnis" className="mb-2 text-3xl font-bold">
            Layanan yang bisa dipesan
          </h2>
          <p className="mb-8 text-ink-muted">Harga satuan di bawah berlaku untuk pelanggan rumah tangga; pesanan volume mendapat penawaran tersendiri.</p>
          <ServiceGrid services={publicServices()} />
        </div>
      </section>

      <section className="section bg-slate-50" aria-labelledby="faq-bisnis">
        <div className="container max-w-3xl">
          <h2 id="faq-bisnis" className="mb-6 text-2xl font-bold">
            Pertanyaan seputar kerja sama bisnis
          </h2>
          <FaqList faqs={faqs} />
          <Link href="/request-quotation" className="btn-primary mt-8">
            Minta penawaran sekarang
          </Link>
        </div>
      </section>
      <JsonLd data={faqSchema(faqs)} />
    </>
  );
}
