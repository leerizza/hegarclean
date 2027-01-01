import Link from "next/link";
import { Coverage } from "@/components/sections/Coverage";
import { FaqList } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { GoogleRating } from "@/components/sections/GoogleRating";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PackageGrid, SubscriptionGrid } from "@/components/sections/Packages";
import { Proof } from "@/components/sections/Proof";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { ServiceGrid, ServiceLinks, servicePriceLabel } from "@/components/sections/ServiceCard";
import { WhyUs } from "@/components/sections/WhyUs";
import { JsonLd } from "@/components/site/JsonLd";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { liveTransportPolicy, minimumOrderRules } from "@/config/rules";
import { generalFaqs } from "@/data/faqs";
import { publicServices, visibleBundles, visibleServices, visibleSubscriptions } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { buildMetadata, faqSchema, offerCatalogSchema } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Jasa Cuci Sofa, Kasur, dan Karpet Bandung | Hegar Clean",
  description:
    "Cuci sofa, kasur, karpet, kursi, dan jok mobil, serta cleaning rumah dan kos di Bandung, Cimahi, dan Lembang. Gratis biaya transport mulai Rp300.000.",
  path: "/",
});

/** Main services, shown first and in full; everything else gets the compact list below them. */
const MAIN_IDS = ["cuci-sofa", "cuci-kasur", "cuci-karpet"];

/** Services shown on the hero price board: what most people come for. */
const BOARD_IDS = ["cuci-sofa", "cuci-kasur", "cuci-karpet", "cuci-kursi", "cuci-jok-mobil", "cleaning-rumah"];

export default function HomePage() {
  const services = visibleServices();
  const board = BOARD_IDS.map((id) => services.find((s) => s.id === id)).filter((s) => s !== undefined);
  const main = MAIN_IDS.map((id) => services.find((s) => s.id === id)).filter((s) => s !== undefined);
  const others = services.filter((s) => !MAIN_IDS.includes(s.id));
  const bundles = visibleBundles();
  const subscriptions = visibleSubscriptions();

  return (
    <>
      {/* Hero: plain statement on the left, the price board on the right. */}
      <section className="border-b border-line">
        <div className="container grid gap-10 py-10 lg:grid-cols-12 lg:gap-8 lg:py-16">
          <div className="lg:col-span-6 lg:pt-4">
            <p className="text-sm font-semibold text-brand">Bandung Raya dan Bandung Barat: Sariwangi, Ciwaruga, Parongpong, Lembang</p>
            <h1 className="mt-3 text-4xl leading-[1.08] sm:text-5xl lg:text-[3.5rem]">
              Jasa cuci sofa, kasur, dan karpet panggilan di Bandung
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
              Tim kami datang membawa mesin dan bahan pembersih, lalu mencuci di tempat. Barang tidak perlu diangkut keluar rumah.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <WhatsAppLink placement="hero" className="btn-wa h-12 px-6 text-base">
                <WhatsAppIcon /> Pesan lewat WhatsApp
              </WhatsAppLink>
              <Link href="/harga#estimasi" className="btn-outline h-12 px-6 text-base">
                Hitung perkiraan biaya
              </Link>
            </div>
            <GoogleRating className="mt-5" />
          </div>

          <aside className="lg:col-span-5 lg:col-start-8" aria-labelledby="papan-harga">
            <div className="rounded border border-line bg-paper p-5 sm:p-6">
              <h2 id="papan-harga" className="flex items-baseline justify-between border-b-2 border-ink pb-3 text-lg">
                Harga
                <span className="text-xs font-semibold text-ink-muted">mulai dari</span>
              </h2>
              <ul>
                {board.map((s) => (
                  <li key={s.id} className="border-b border-line last:border-0">
                    <Link href={s.path} className="flex items-baseline justify-between gap-4 py-3 hover:text-brand">
                      <span className="font-semibold">{s.name}</span>
                      <span className="num whitespace-nowrap text-sm font-bold">{servicePriceLabel(s).replace(/^mulai /, "")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 border-t border-line pt-4 text-sm leading-relaxed text-ink-muted">
                Minimal pemesanan cuci furnitur {formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan. Gratis biaya transport
                untuk pesanan mulai {formatRupiah(liveTransportPolicy.freeAboveSubtotal ?? 0)}.
              </p>
              <Link href="/harga" className="link mt-3 inline-block text-sm">
                Lihat semua harga
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="section" aria-labelledby="layanan">
        <div className="container">
          <SectionHeading
            id="layanan"
            title="Cuci sofa, kasur, dan karpet"
            intro="Dikerjakan di tempat dengan mesin ekstraksi. Alat dan bahan pembersih kami yang bawa."
          />
          <ServiceGrid services={main} columns={3} />
          {others.length > 0 && (
            <>
              <h3 className="mb-2 mt-10 text-lg">Layanan lain</h3>
              <ServiceLinks services={others} />
            </>
          )}
        </div>
      </section>

      {bundles.length > 0 && (
        <section className="section bg-paper" aria-labelledby="paket">
          <div className="container">
            <SectionHeading id="paket" title="Paket gabungan" />
            <PackageGrid bundles={bundles} />
          </div>
        </section>
      )}

      <WhyUs />

      <HowItWorks />

      {subscriptions.length > 0 && (
        <section className="section bg-paper" aria-labelledby="langganan">
          <div className="container">
            <SectionHeading
              id="langganan"
              title="Langganan bulanan"
              intro="General cleaning rumah atau kamar kos dengan jadwal tetap setiap bulan. Hari kunjungan diatur bersama admin."
            />
            <SubscriptionGrid plans={subscriptions} />
          </div>
        </section>
      )}

      <Proof />

      <section className="bg-ink py-12 text-white lg:py-14" aria-labelledby="bisnis">
        <div className="container grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <h2 id="bisnis" className="text-2xl text-white sm:text-3xl">
              Untuk hotel, kos, villa, dan kantor
            </h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-white/75">
              Perlu mencuci banyak kasur, sofa, atau kursi sekaligus? Kirim jenis properti, jumlah unit, dan jadwal yang diinginkan. Kami
              kirim penawaran tertulis.
            </p>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <Link href="/corporate-cleaning" className="btn bg-white text-ink hover:bg-paper">
              Minta penawaran untuk bisnis
            </Link>
          </div>
        </div>
      </section>

      <Coverage />

      <section id="faq" className="section scroll-mt-20 bg-paper" aria-labelledby="faq-title">
        <div className="container grid gap-6 lg:grid-cols-12">
          <h2 id="faq-title" className="text-2xl sm:text-3xl lg:col-span-4">
            Pertanyaan yang sering diajukan
          </h2>
          <div className="lg:col-span-8">
            <FaqList faqs={generalFaqs} />
          </div>
        </div>
      </section>

      <FinalCta />

      <JsonLd data={offerCatalogSchema(publicServices())} />
      <JsonLd data={faqSchema(generalFaqs)} />
    </>
  );
}
