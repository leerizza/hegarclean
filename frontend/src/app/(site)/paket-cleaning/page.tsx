import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { PackageGrid } from "@/components/sections/Packages";
import { visibleBundles } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

const hasApproved = () => visibleBundles({ preview: false }).length > 0;

export function generateMetadata() {
  return buildMetadata({
    title: "Paket Cleaning Bandung",
    description: "Paket gabungan beberapa layanan Hegar Clean dalam satu kunjungan.",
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
      <section className="container pb-14 pt-6 lg:pb-20 lg:pt-10">
        <h1 className="text-4xl sm:text-5xl">Paket Cleaning</h1>
        {bundles.length > 0 ? (
          <div className="mt-8">
            <PackageGrid bundles={bundles} />
          </div>
        ) : (
          <p className="card mt-8 max-w-2xl text-ink-muted" role="status">
            Paket gabungan sedang kami siapkan. Sementara itu, beberapa layanan tetap bisa digabung dalam satu kunjungan. Hitung perkiraan biayanya di halaman Harga.
          </p>
        )}
      </section>
      <FinalCta />
    </>
  );
}
