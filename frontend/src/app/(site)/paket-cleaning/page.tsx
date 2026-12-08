import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { PackageGrid } from "@/components/sections/Packages";
import { visibleBundles } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

const hasApproved = () => visibleBundles({ preview: false }).length > 0;

export function generateMetadata() {
  return buildMetadata({
    title: "Paket Cleaning Hemat Bandung",
    description: "Paket gabungan layanan cleaning Hegar Clean dalam satu kunjungan.",
    path: "/paket-cleaning",
    // Thin page until packages are approved — keep it out of the index.
    noindex: !hasApproved(),
  });
}

export default function PackagesPage() {
  const bundles = visibleBundles();
  return (
    <>
      <Breadcrumbs items={[{ name: "Paket Cleaning", path: "/paket-cleaning" }]} />
      <section className="container py-8 lg:py-12">
        <h1 className="text-4xl font-bold sm:text-5xl">Paket Cleaning</h1>
        {bundles.length > 0 ? (
          <div className="mt-8">
            <PackageGrid bundles={bundles} />
          </div>
        ) : (
          <p className="card mt-8 max-w-2xl text-ink-muted" role="status">
            Paket gabungan sedang kami siapkan. Sementara itu, Anda tetap bisa menggabungkan beberapa layanan dalam satu kunjungan — hitung estimasinya di halaman Harga.
          </p>
        )}
      </section>
      <FinalCta />
    </>
  );
}
