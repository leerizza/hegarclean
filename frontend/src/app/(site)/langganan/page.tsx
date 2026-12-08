import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { SubscriptionGrid } from "@/components/sections/Packages";
import { visibleSubscriptions } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata() {
  return buildMetadata({
    title: "Langganan Cleaning Bulanan Bandung",
    description:
      "Langganan cleaning rumah dan kamar kos bulanan di Bandung, mulai Rp249.000/bulan. Jadwal rutin, lebih hemat dibanding pesan satuan. Tanya via WhatsApp.",
    path: "/langganan",
    noindex: visibleSubscriptions({ preview: false }).length === 0,
  });
}

export default function SubscriptionsPage() {
  const plans = visibleSubscriptions();
  return (
    <>
      <Breadcrumbs items={[{ name: "Langganan", path: "/langganan" }]} />
      <section className="container py-8 lg:py-12">
        <h1 className="text-4xl font-bold sm:text-5xl">Langganan Cleaning Bulanan</h1>
        {plans.length > 0 && (
          <p className="mt-3 max-w-2xl text-lg text-ink-muted">
            General cleaning rumah atau kamar kos dengan jadwal rutin setiap bulan, lebih hemat dibanding pesan satuan. Pilih paket, lalu
            admin akan mengatur hari kunjungan dan menjelaskan ketentuannya lewat WhatsApp.
          </p>
        )}
        {plans.length > 0 ? (
          <div className="mt-8">
            <SubscriptionGrid plans={plans} />
          </div>
        ) : (
          <p className="card mt-8 max-w-2xl text-ink-muted" role="status">
            Program langganan bulanan sedang disiapkan. Ingin jadwal rutin? Ceritakan kebutuhan Anda via WhatsApp.
          </p>
        )}
      </section>
      <FinalCta />
    </>
  );
}
