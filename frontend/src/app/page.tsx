import Image from "next/image";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Coverage } from "@/components/sections/Coverage";
import { FaqList } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PackageGrid, SubscriptionGrid } from "@/components/sections/Packages";
import { Proof } from "@/components/sections/Proof";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { ServiceGrid } from "@/components/sections/ServiceCard";
import { WhyUs } from "@/components/sections/WhyUs";
import { JsonLd } from "@/components/site/JsonLd";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { liveTransportPolicy, minimumOrderRules } from "@/config/rules";
import { generalFaqs } from "@/data/faqs";
import { visibleBundles, visibleServices, visibleSubscriptions } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { buildMetadata, faqSchema, localBusinessSchema } from "@/lib/seo";
import { templates } from "@/lib/whatsapp";

export const metadata = buildMetadata({
  title: "Jasa Cuci Sofa, Kasur & Karpet Panggilan Bandung | Hegar Clean",
  description:
    "Cuci sofa, kasur, karpet & jok mobil di rumah Anda — Bandung, Cimahi, Lembang. Harga per item tertulis, gratis transport order mulai Rp300.000. Pesan via WhatsApp.",
  path: "/",
});

export default function HomePage() {
  const services = visibleServices();
  const bundles = visibleBundles();
  const subscriptions = visibleSubscriptions();

  return (
    <>
      {/* 1–2. Hero + primary CTAs */}
      <section className="border-b border-slate-100 bg-slate-50">
        <div className="container grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="eyebrow mb-3">Bandung · Cimahi · Lembang</p>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
              Jasa Cuci Sofa, Kasur & Karpet <span className="text-brand">Panggilan</span> di Bandung
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
              Furnitur lebih bersih dan segar tanpa diangkut keluar rumah. Pilih layanan, cek harganya, lalu pesan lewat WhatsApp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <WhatsAppLink placement="hero" className="btn-wa h-12 px-7 text-base">
                <WhatsAppIcon /> Pesan via WhatsApp
              </WhatsAppLink>
              <Link href="/harga#estimasi" className="btn-outline h-12 px-7 text-base">
                Hitung estimasi harga
              </Link>
            </div>
            <ul className="mt-8 grid gap-2 text-sm text-ink-muted sm:grid-cols-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" aria-hidden="true" /> Dikerjakan di lokasi Anda
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" aria-hidden="true" /> Gratis transport order mulai {formatRupiah(liveTransportPolicy.freeAboveSubtotal ?? 0)}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" aria-hidden="true" /> Harga per item tercantum jelas
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand" aria-hidden="true" /> Jadwal dikonfirmasi lewat WhatsApp
              </li>
            </ul>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-slate-200">
            <Image
              src="/images/living-room-1080.webp"
              alt="Ruang tamu terang dengan sofa putih dan karpet yang bersih"
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* 3–4. Popular services + starting prices */}
      <section className="section" aria-labelledby="layanan">
        <div className="container">
          <SectionHeading
            id="layanan"
            eyebrow="Layanan & harga mulai"
            title="Layanan paling sering dipesan"
            intro={`Minimum pemesanan cuci furnitur ${formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan — layanan boleh digabung.`}
          />
          <ServiceGrid services={services} />
          <p className="mt-6 text-sm">
            <Link href="/harga" className="font-semibold text-brand hover:underline">
              Lihat daftar harga lengkap →
            </Link>
          </p>
        </div>
      </section>

      {/* 5. Bundles — only when approved */}
      {bundles.length > 0 && (
        <section className="section bg-slate-50" aria-labelledby="paket">
          <div className="container">
            <SectionHeading id="paket" eyebrow="Paket hemat" title="Gabungkan layanan dalam satu kunjungan" />
            <PackageGrid bundles={bundles} />
          </div>
        </section>
      )}

      {/* 6 + 9. Before/after & testimonials */}
      <Proof />

      {/* 7. How it works */}
      <HowItWorks />

      {/* 8. Why us */}
      <WhyUs />

      {/* 10. Subscriptions — only when approved */}
      {subscriptions.length > 0 && (
        <section className="section bg-slate-50" aria-labelledby="langganan">
          <div className="container">
            <SectionHeading id="langganan" eyebrow="Langganan bulanan" title="Rumah tetap rapi tanpa harus ingat jadwal" />
            <SubscriptionGrid plans={subscriptions} />
          </div>
        </section>
      )}

      {/* 11. Corporate */}
      <section className="section bg-slate-50" aria-labelledby="bisnis">
        <div className="container grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow mb-2">Untuk bisnis</p>
            <h2 id="bisnis" className="text-3xl font-bold">Hotel, kos, villa & kantor</h2>
            <p className="mt-3 leading-relaxed text-ink-muted">
              Butuh cuci banyak kasur, sofa atau kursi sekaligus? Ceritakan jenis properti, jumlah unit dan jadwal yang diinginkan. Kami siapkan penawaran tertulis sesuai kebutuhan Anda.
            </p>
          </div>
          <div className="flex lg:justify-end">
            <WhatsAppLink placement="home_corporate" message={templates.corporate()} className="btn-primary h-12 px-7">
              Minta penawaran bisnis
            </WhatsAppLink>
          </div>
        </div>
      </section>

      {/* 12. Coverage */}
      <Coverage />

      {/* 13. FAQ */}
      <section id="faq" className="section scroll-mt-20 bg-slate-50" aria-labelledby="faq-title">
        <div className="container max-w-3xl">
          <SectionHeading id="faq-title" eyebrow="FAQ" title="Pertanyaan yang sering ditanyakan" />
          <FaqList faqs={generalFaqs} />
        </div>
      </section>

      {/* 14. Final CTA */}
      <FinalCta />

      <JsonLd data={localBusinessSchema()} />
      <JsonLd data={faqSchema(generalFaqs)} />
    </>
  );
}
