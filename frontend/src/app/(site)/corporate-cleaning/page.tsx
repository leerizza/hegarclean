import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqList } from "@/components/sections/FaqList";
import { SectionHeading } from "@/components/sections/SectionHeading";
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
  title: "Jasa Cuci Kasur dan Sofa untuk Hotel, Kos, dan Kantor Bandung",
  description:
    "Cuci kasur, sofa, karpet, dan kursi dalam jumlah banyak untuk hotel, guest house, kos, villa, dan kantor di Bandung. Minta penawaran tertulis sesuai jumlah unit.",
  path: "/corporate-cleaning",
});

const segments = ["Hotel dan guest house", "Kos dan apartemen", "Villa dan Airbnb", "Kantor dan coworking space", "Restoran dan kafe", "Pengelola properti"];

const steps = [
  { title: "Kirim kebutuhan", text: "Jenis properti, jumlah unit, dan jadwal yang diinginkan, lewat formulir atau WhatsApp." },
  { title: "Survei kalau perlu", text: "Untuk jumlah besar atau kondisi khusus, tim melihat lokasi atau foto dulu." },
  { title: "Penawaran tertulis", text: "Berisi harga per unit sesuai jumlah, jadwal pengerjaan, dan jumlah tim." },
  { title: "Jadwal menyesuaikan", text: "Pengerjaan bisa diatur saat tingkat hunian rendah supaya operasional tidak terganggu." },
];

const faqs: FaqItem[] = [
  {
    q: "Apakah ada harga khusus untuk jumlah banyak?",
    a: "Ada. Harganya dihitung per proyek berdasarkan jumlah unit, kondisi, dan lokasi, lalu dikirim sebagai penawaran tertulis.",
  },
  {
    q: "Berapa minimal pemesanan untuk bisnis?",
    a: `Minimal ${formatRupiah(minimumOrderRules.corporate.amount)} per kunjungan.`,
  },
  {
    q: "Bisa dijadwalkan rutin?",
    a: "Bisa. Sampaikan frekuensinya (mingguan atau bulanan) saat meminta penawaran. Jadwal dan harga rutin disepakati di penawaran.",
  },
];

export default function CorporatePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Untuk Bisnis", path: "/corporate-cleaning" }]} />
      <section className="container pb-14 pt-6 lg:pb-16 lg:pt-10">
        <h1 className="max-w-3xl text-4xl leading-tight sm:text-5xl">Cuci Kasur, Sofa, dan Karpet untuk Hotel, Kos, dan Kantor</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-muted">
          Kami mencuci di lokasi properti, dalam jumlah banyak, dengan jadwal yang disesuaikan dengan operasional Anda. Harga untuk jumlah
          banyak dikirim dalam penawaran tertulis.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/request-quotation" className="btn-primary h-12 px-7 text-base">
            Minta penawaran
          </Link>
          <WhatsAppLink placement="corporate_hero" message={templates.corporate()} className="btn-wa h-12 px-7 text-base">
            <WhatsAppIcon /> Tanya lewat WhatsApp
          </WhatsAppLink>
        </div>
        <p className="mt-8 max-w-3xl text-sm leading-relaxed text-ink-muted">
          <span className="font-bold text-ink">Bisa untuk:</span> {segments.join(", ")}.
        </p>
      </section>

      <section className="section bg-paper" aria-labelledby="alur">
        <div className="container">
          <SectionHeading id="alur" title="Alur kerja sama" />
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title}>
                <p className="num text-4xl font-extrabold text-brand" aria-hidden="true">
                  {i + 1}
                </p>
                <h3 className="mt-2 text-lg">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="layanan-bisnis">
        <div className="container">
          <SectionHeading
            id="layanan-bisnis"
            title="Layanan yang bisa dipesan"
            intro="Harga satuan di bawah ini untuk pelanggan rumah tangga. Pesanan dalam jumlah banyak mendapat penawaran tersendiri."
          />
          <ServiceGrid services={publicServices()} />
        </div>
      </section>

      <section className="section bg-paper" aria-labelledby="faq-bisnis">
        <div className="container grid gap-6 lg:grid-cols-12">
          <h2 id="faq-bisnis" className="text-2xl lg:col-span-4">
            Pertanyaan seputar kerja sama bisnis
          </h2>
          <div className="lg:col-span-8">
            <FaqList faqs={faqs} />
            <Link href="/request-quotation" className="btn-primary mt-8">
              Isi formulir penawaran
            </Link>
          </div>
        </div>
      </section>
      <JsonLd data={faqSchema(faqs)} />
    </>
  );
}
