import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { verifiedAreas } from "@/config/areas";
import { liveTransportPolicy } from "@/config/rules";
import { site } from "@/config/site";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Area Layanan Cuci Sofa dan Kasur: Bandung, Cimahi, Lembang",
  description:
    "Area layanan Hegar Clean: seluruh Kota Bandung, Kabupaten Bandung, Cimahi, Lembang, Padalarang, Parongpong, dan Bandung Barat. Gratis transport untuk pesanan mulai Rp300.000.",
  path: "/area-layanan",
});

export default function AreasPage() {
  const areas = verifiedAreas();
  return (
    <>
      <Breadcrumbs items={[{ name: "Area Layanan", path: "/area-layanan" }]} />
      <section className="container pb-14 pt-6 lg:pb-20 lg:pt-10">
        <h1 className="text-4xl sm:text-5xl">Area Layanan</h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-muted">
          Tim kami berangkat dari Sariwangi, Parongpong (Bandung Barat). {liveTransportPolicy.customerNote}
        </p>
        <ul className="mt-10 grid border-b border-line md:grid-cols-2 md:gap-x-12">
          {areas.map((a) => (
            <li key={a.slug} className="border-t border-line py-4">
              <h2 className="text-lg">
                {a.landingPage ? (
                  <Link href={`/area-layanan/${a.slug}`} className="link">
                    {a.name}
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
          Alamat tidak ada di daftar? Tanyakan lewat WhatsApp ke {site.phoneDisplay}. Kami cek dulu apakah lokasinya bisa dijangkau.
        </p>
      </section>
      <FinalCta />
    </>
  );
}
