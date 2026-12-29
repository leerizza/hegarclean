import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { EstimateCalculator } from "@/components/sections/EstimateCalculator";
import { PriceTable } from "@/components/sections/PriceTable";
import { verifiedAreas } from "@/config/areas";
import { env } from "@/config/env";
import { comboDiscountRule, liveTransportPolicy, minimumOrderPolicy, minimumOrderRules } from "@/config/rules";
import { getServiceById, publicServices, startingPrice, visiblePrices, visibleServices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { buildMetadata, offerCatalogSchema } from "@/lib/seo";
import type { MinimumOrderCategory } from "@/lib/types";

/** Starting price from the catalog, so the metadata cannot drift from the price list. */
const priceOf = (id: string) => formatRupiah(startingPrice(getServiceById(id)!, { preview: false })!);

export const metadata = buildMetadata({
  title: "Daftar Harga Cuci Sofa, Kasur, Karpet, dan Cleaning Bandung",
  description: `Harga Hegar Clean: cuci sofa mulai ${priceOf("cuci-sofa")}/dudukan, kasur ${priceOf("cuci-kasur")}, karpet ${priceOf("cuci-karpet")}/m² per sisi, kursi ${priceOf("cuci-kursi")}, cleaning rumah ${priceOf("cleaning-rumah")}.`,
  path: "/harga",
});

export default function PricingPage() {
  const services = visibleServices();
  const calculatorServices = services.map((s) => ({ ...s, prices: visiblePrices(s) }));
  const usedMinimums = [...new Set(services.map((s) => s.minimumOrderCategory))] as MinimumOrderCategory[];

  return (
    <>
      <Breadcrumbs items={[{ name: "Harga", path: "/harga" }]} />
      <JsonLd data={offerCatalogSchema(publicServices())} />
      <section className="container pb-14 pt-6 lg:pb-20 lg:pt-10">
        <h1 className="text-4xl sm:text-5xl">Daftar Harga</h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-muted">
          Harga per item untuk semua layanan. Harga cuci furnitur sudah termasuk vakum dan pencucian. Totalnya dikonfirmasi admin setelah
          tahu ukuran, kondisi, dan lokasi.
        </p>

        <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {services.map((s) => (
            <div key={s.id} className="border-t-2 border-ink pt-3">
              <PriceTable service={s} caption={s.name} />
              <Link href={s.path} className="link mt-2 inline-block text-sm">
                Rincian {s.name.toLowerCase()}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {minimumOrderPolicy.approval === "approved" && (
            <div className="card">
              <h2 className="text-xl">Minimal pemesanan</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {usedMinimums.map((c) => (
                  <li key={c} className="flex justify-between">
                    <span className="text-ink-muted">{minimumOrderRules[c].label}</span>
                    <span className="num font-semibold">{formatRupiah(minimumOrderRules[c].amount)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                Berlaku per kunjungan dan per alamat, dihitung dari total layanan setelah potongan, di luar biaya transport. Beberapa layanan
                dalam satu kunjungan boleh digabung. Kalau kategorinya berbeda, yang berlaku adalah minimal yang tertinggi.
              </p>
            </div>
          )}
          <div className="card">
            <h2 className="text-xl">Biaya transport</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{liveTransportPolicy.customerNote}</p>
          </div>
          {comboDiscountRule.approval === "approved" && (
            <div className="card bg-paper md:col-span-2">
              <h2 className="text-xl">{comboDiscountRule.label}</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {comboDiscountRule.customerNote} Potongan dihitung otomatis di kalkulator, dan tidak akan membuat pesanan turun di bawah
                minimal pemesanan atau kehilangan gratis biaya transport.
              </p>
            </div>
          )}
        </div>
      </section>

      <section id="estimasi" className="section scroll-mt-20 bg-paper" aria-labelledby="estimasi-title">
        <div className="container">
          <h2 id="estimasi-title" className="text-3xl">
            Hitung perkiraan biaya
          </h2>
          <p className="mb-8 mt-2 max-w-2xl text-ink-muted">
            Pilih layanan untuk satu kunjungan. Rincian dan perkiraan biayanya dikirim ke WhatsApp admin untuk dikonfirmasi.
          </p>
          <EstimateCalculator
            services={calculatorServices}
            transportPolicy={liveTransportPolicy}
            areas={verifiedAreas().map((a) => a.name)}
            allowProposedPrices={env.previewDrafts}
          />
        </div>
      </section>
    </>
  );
}
