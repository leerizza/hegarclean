import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { SubscriptionGrid } from "@/components/sections/Packages";
import { visibleSubscriptions } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata() {
  return buildMetadata({
    title: "Langganan Cleaning Bulanan Bandung",
    description:
      "Langganan cleaning rumah dan kamar kos bulanan di Bandung, mulai Rp249.000 per bulan. Jadwal rutin, lebih murah dibanding pesan satuan. Tanya lewat WhatsApp.",
    path: "/langganan",
    noindex: visibleSubscriptions({ preview: false }).length === 0,
  });
}

export default function SubscriptionsPage() {
  const plans = visibleSubscriptions();
  return (
    <>
      <Breadcrumbs items={[{ name: "Langganan", path: "/langganan" }]} />
      <section className="container pb-14 pt-6 lg:pb-20 lg:pt-10">
        <h1 className="text-4xl sm:text-5xl">Langganan Cleaning Bulanan</h1>
        {plans.length > 0 && (
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-muted">
            General cleaning rumah atau kamar kos dengan jadwal rutin setiap bulan, lebih murah dibanding memesan satuan. Pilih paket, lalu
            admin akan mengatur hari kunjungan dan menjelaskan ketentuannya lewat WhatsApp.
          </p>
        )}
        {plans.length > 0 ? (
          <div className="mt-10">
            <SubscriptionGrid plans={plans} />
          </div>
        ) : (
          <p className="card mt-8 max-w-2xl text-ink-muted" role="status">
            Program langganan bulanan sedang disiapkan. Kalau perlu jadwal rutin, sampaikan kebutuhan Anda lewat WhatsApp.
          </p>
        )}
      </section>
      <FinalCta />
    </>
  );
}
