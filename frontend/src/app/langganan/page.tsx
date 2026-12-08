import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { SubscriptionGrid } from "@/components/sections/Packages";
import { visibleSubscriptions } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata() {
  return buildMetadata({
    title: "Langganan Cleaning Bulanan Bandung",
    description: "Paket langganan cleaning bulanan Hegar Clean.",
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
