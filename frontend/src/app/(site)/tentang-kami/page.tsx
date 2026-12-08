import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { PhoneLink } from "@/components/site/PhoneLink";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { servicePriceLabel } from "@/components/sections/ServiceCard";
import { absoluteUrl } from "@/config/env";
import { verifiedAreas } from "@/config/areas";
import { liveTransportPolicy, minimumOrderRules } from "@/config/rules";
import { site } from "@/config/site";
import { publicServices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { BUSINESS_ID, WEBSITE_ID, buildMetadata } from "@/lib/seo";

const description =
  "Profil Hegar Clean: jasa cuci furnitur dan cleaning panggilan dari Parongpong untuk Bandung, Cimahi, dan Lembang. Layanan, area, jam operasional, dan kontak.";

export const metadata = buildMetadata({
  title: "Tentang Hegar Clean, Jasa Cleaning Panggilan Bandung",
  description,
  path: "/tentang-kami",
});

/**
 * Business profile: one page that states the verified facts about the
 * business (what it is, where it works, hours, contact, how to order).
 * Every value comes from config/catalog, so it cannot drift from the rest of the site.
 */
export default function AboutPage() {
  const services = publicServices();
  const areas = verifiedAreas().map((a) => a.name);
  return (
    <>
      <Breadcrumbs items={[{ name: "Tentang Kami", path: "/tentang-kami" }]} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          "@id": `${absoluteUrl("/tentang-kami")}#webpage`,
          url: absoluteUrl("/tentang-kami"),
          name: "Tentang Hegar Clean",
          description,
          inLanguage: "id-ID",
          isPartOf: { "@id": WEBSITE_ID },
          about: { "@id": BUSINESS_ID },
        }}
      />
      <article className="container max-w-4xl py-8 lg:py-12">
        <h1 className="text-4xl">Tentang {site.name}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-muted">
          {site.name} adalah jasa cuci furnitur dan cleaning panggilan yang berbasis di {site.address.locality}, {site.address.subregion}. Tim
          kami datang ke rumah, kos, apartemen, atau kantor pelanggan dengan membawa mesin dan bahan pembersih sendiri. Kami tidak punya toko
          atau kantor untuk dikunjungi pelanggan.
        </p>

        <section className="mt-10 border-t border-line pt-6" aria-labelledby="ringkasan">
          <h2 id="ringkasan" className="text-2xl">
            Ringkasan
          </h2>
          <dl className="mt-4 divide-y divide-line text-sm sm:text-base">
            {[
              ["Nama usaha", site.name],
              ["Jenis usaha", "Jasa kebersihan panggilan (tim datang ke lokasi pelanggan)"],
              ["Berbasis di", `${site.address.locality}, ${site.address.subregion}, ${site.address.region}`],
              ["Area layanan", areas.join(", ")],
              ["Jam operasional", site.openingHoursText],
              ["Minimal pemesanan", `${formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan untuk cuci furnitur`],
              ["Biaya transport", liveTransportPolicy.customerNote],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-6">
                <dt className="font-bold">{k}</dt>
                <dd className="text-ink-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-10 border-t border-line pt-6" aria-labelledby="layanan">
          <h2 id="layanan" className="text-2xl">
            Layanan
          </h2>
          <ul className="mt-4 divide-y divide-line">
            {services.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-4 py-3">
                <Link href={s.path} className="link">
                  {s.name}
                </Link>
                <span className="num shrink-0 text-sm font-bold">{servicePriceLabel(s)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-muted">
            Rincian harga per ukuran ada di{" "}
            <Link href="/harga" className="link">
              halaman Harga
            </Link>
            .
          </p>
        </section>

        <section className="mt-10 border-t border-line pt-6" aria-labelledby="cara-kerja">
          <h2 id="cara-kerja" className="text-2xl">
            Cara kerja
          </h2>
          <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed text-ink-muted">
            <li>
              Pelanggan memilih layanan dan menghitung perkiraan biaya di{" "}
              <Link href="/harga#estimasi" className="link">
                kalkulator
              </Link>
              , lalu mengirim rinciannya lewat WhatsApp.
            </li>
            <li>Admin mengonfirmasi jadwal, biaya transport kalau ada, dan harga akhir.</li>
            <li>
              Tim datang membawa mesin dan bahan pembersih. Sofa, kasur, dan karpet dicuci dengan mesin ekstraksi di tempat. Pelanggan cukup
              menyediakan listrik dan air.
            </li>
          </ol>
        </section>

        <section className="mt-10 border-t border-line pt-6" aria-labelledby="kontak">
          <h2 id="kontak" className="text-2xl">
            Kontak
          </h2>
          <ul className="mt-4 space-y-2">
            <li>
              WhatsApp dan telepon:{" "}
              <PhoneLink href={`tel:${site.phoneE164}`} placement="about" className="link num">
                {site.phoneDisplay}
              </PhoneLink>
            </li>
            <li>
              Email:{" "}
              <a href={`mailto:${site.email}`} className="link">
                {site.email}
              </a>
            </li>
            <li>
              Instagram:{" "}
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="link">
                {site.instagram.handle}
              </a>
            </li>
          </ul>
          <WhatsAppLink placement="about" className="btn-wa mt-6">
            <WhatsAppIcon /> Tanya jadwal lewat WhatsApp
          </WhatsAppLink>
        </section>
      </article>
    </>
  );
}
