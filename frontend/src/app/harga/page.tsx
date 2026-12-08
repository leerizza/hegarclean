import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EstimateCalculator } from "@/components/sections/EstimateCalculator";
import { PriceTable } from "@/components/sections/PriceTable";
import { verifiedAreas } from "@/config/areas";
import { env } from "@/config/env";
import { comboDiscountRule, liveTransportPolicy, minimumOrderPolicy, minimumOrderRules } from "@/config/rules";
import { visiblePrices, visibleServices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";
import type { MinimumOrderCategory } from "@/lib/types";

export const metadata = buildMetadata({
  title: "Daftar Harga Cuci Sofa, Kasur, Karpet & Kursi Bandung",
  description:
    "Harga resmi Hegar Clean: cuci sofa mulai Rp95.000/dudukan, kasur mulai Rp235.000, karpet Rp30.000/meter, kursi mulai Rp40.000, jok mobil Rp80.000. Hemat 10% untuk 2 jenis barang.",
  path: "/harga",
});

export default function PricingPage() {
  const services = visibleServices();
  const calculatorServices = services.map((s) => ({ ...s, prices: visiblePrices(s) }));
  const usedMinimums = [...new Set(services.map((s) => s.minimumOrderCategory))] as MinimumOrderCategory[];

  return (
    <>
      <Breadcrumbs items={[{ name: "Harga", path: "/harga" }]} />
      <section className="container py-8 lg:py-12">
        <h1 className="text-4xl font-bold sm:text-5xl">Daftar Harga Hegar Clean</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-muted">
          Harga per item di bawah ini sudah termasuk vakum dan pencucian. Total akhir dikonfirmasi admin setelah melihat ukuran, kondisi dan lokasi.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {services.map((s) => (
            <div key={s.id} className="card">
              <PriceTable service={s} caption={s.name} />
              <Link href={s.path} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
                Detail {s.name.toLowerCase()} →
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {minimumOrderPolicy.approval === "approved" && (
            <div className="card">
              <h2 className="text-xl font-bold">Minimum pemesanan</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {usedMinimums.map((c) => (
                  <li key={c} className="flex justify-between">
                    <span className="text-ink-muted">{minimumOrderRules[c].label}</span>
                    <span className="font-semibold">{formatRupiah(minimumOrderRules[c].amount)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                Berlaku per kunjungan dan per alamat, dihitung dari total layanan setelah diskon (tidak termasuk transport). Beberapa layanan dalam satu kunjungan boleh digabung; bila kategorinya berbeda, berlaku minimum yang tertinggi.
              </p>
            </div>
          )}
          <div className="card">
            <h2 className="text-xl font-bold">Transport</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{liveTransportPolicy.customerNote}</p>
          </div>
          {comboDiscountRule.approval === "approved" && (
            <div className="card border-emerald-200 bg-emerald-50 md:col-span-2">
              <h2 className="text-xl font-bold">{comboDiscountRule.label}</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {comboDiscountRule.customerNote} Diskon dihitung otomatis di kalkulator, dan tidak membuat pesanan turun di bawah minimum
                pemesanan atau kehilangan gratis transport.
              </p>
            </div>
          )}
        </div>
      </section>

      <section id="estimasi" className="section scroll-mt-20 bg-slate-50" aria-labelledby="estimasi-title">
        <div className="container">
          <h2 id="estimasi-title" className="text-3xl font-bold">
            Hitung estimasi & kirim pesanan
          </h2>
          <p className="mb-8 mt-2 max-w-2xl text-ink-muted">
            Pilih layanan untuk satu kunjungan. Estimasi dan detail pesanan akan terkirim ke WhatsApp admin untuk dikonfirmasi.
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
