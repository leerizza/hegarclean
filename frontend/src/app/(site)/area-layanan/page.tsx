import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { verifiedAreas } from "@/config/areas";
import { liveTransportPolicy } from "@/config/rules";
import { site } from "@/config/site";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Area Layanan Cuci Sofa & Kasur — Bandung, Cimahi, Lembang",
  description:
    "Area layanan Hegar Clean: Kota Bandung, Cimahi, Lembang, Padalarang, Parongpong dan Bandung Barat. Gratis transport untuk order mulai Rp300.000.",
  path: "/area-layanan",
});

export default function AreasPage() {
  const areas = verifiedAreas();
  return (
    <>
      <Breadcrumbs items={[{ name: "Area Layanan", path: "/area-layanan" }]} />
      <section className="container py-8 lg:py-12">
        <h1 className="text-4xl font-bold sm:text-5xl">Area Layanan</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-muted">
          Tim kami berangkat dari Sariwangi, Parongpong (Bandung Barat). {liveTransportPolicy.customerNote}
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <li key={a.slug} className="card">
              <h2 className="text-lg font-bold">
                {a.landingPage ? (
                  <Link href={`/area-layanan/${a.slug}`} className="hover:text-brand">
                    {a.name} →
                  </Link>
                ) : (
                  a.name
                )}
              </h2>
              {a.districts.length > 0 && <p className="mt-1 text-sm text-ink-muted">{a.districts.join(", ")}</p>}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-ink-muted">
          Alamat Anda tidak ada di daftar? Hubungi {site.phoneDisplay} via WhatsApp — kami cek apakah bisa dijangkau.
        </p>
      </section>
      <FinalCta />
    </>
  );
}
