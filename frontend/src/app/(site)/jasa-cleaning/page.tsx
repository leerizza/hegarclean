import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { ServiceCatalog, type CatalogCard } from "@/components/sections/ServiceCatalog";
import { categories } from "@/data/catalog";
import { servicePriceLabel } from "@/components/sections/ServiceCard";
import { visibleServices } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Layanan Cuci Furnitur dan Cleaning Rumah Bandung",
  description:
    "Semua layanan Hegar Clean di Bandung: cuci sofa, kasur, karpet, kursi, dan jok mobil, serta cleaning rumah, kos, dan apartemen. Cek harga dan pesan lewat WhatsApp.",
  path: "/jasa-cleaning",
});

export default function CatalogPage() {
  const cards: CatalogCard[] = visibleServices().map((s) => ({
    service: { id: s.id, name: s.name, summary: s.summary, path: s.path, category: s.category },
    priceLabel: servicePriceLabel(s),
  }));

  return (
    <>
      <Breadcrumbs items={[{ name: "Layanan", path: "/jasa-cleaning" }]} />
      <section className="container pb-14 pt-6 lg:pb-20 lg:pt-10">
        <h1 className="text-4xl sm:text-5xl">Semua Layanan</h1>
        <p className="mb-8 mt-3 max-w-2xl text-lg leading-relaxed text-ink-muted">
          Semua layanan dikerjakan di tempat, di Bandung dan sekitarnya. Pilih layanan untuk melihat daftar harga, apa saja yang termasuk, dan
          cara memesannya.
        </p>
        <ServiceCatalog cards={cards} categories={categories} />
      </section>
      <FinalCta />
    </>
  );
}
