import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { ServiceCatalog, type CatalogCard } from "@/components/sections/ServiceCatalog";
import { categories } from "@/data/catalog";
import { startingPrice, unitSuffix, visiblePrices, visibleServices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Layanan Cuci Furnitur & Cleaning Rumah Bandung",
  description:
    "Semua layanan Hegar Clean di Bandung: cuci sofa, kasur, karpet, kursi, jok mobil, cleaning rumah, kos dan apartemen. Bandingkan harga dan pesan via WhatsApp.",
  path: "/jasa-cleaning",
});

export default function CatalogPage() {
  const cards: CatalogCard[] = visibleServices().map((s) => {
    const price = startingPrice(s);
    const item = visiblePrices(s).find((p) => p.amount === price);
    return {
      service: { id: s.id, name: s.name, summary: s.summary, path: s.path, category: s.category },
      priceLabel: price !== null ? `Mulai dari ${formatRupiah(price)}${item ? unitSuffix(item) : ""}` : "Harga via konsultasi",
    };
  });

  return (
    <>
      <Breadcrumbs items={[{ name: "Layanan", path: "/jasa-cleaning" }]} />
      <section className="container py-8 lg:py-12">
        <h1 className="text-4xl font-bold sm:text-5xl">Layanan Hegar Clean</h1>
        <p className="mb-8 mt-3 max-w-2xl text-lg text-ink-muted">
          Semua layanan dikerjakan di lokasi Anda di Bandung dan sekitarnya. Pilih layanan untuk melihat harga lengkap, apa saja yang termasuk, dan cara pesannya.
        </p>
        <ServiceCatalog cards={cards} categories={categories} />
      </section>
      <FinalCta />
    </>
  );
}
