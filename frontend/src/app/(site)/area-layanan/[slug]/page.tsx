import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqList } from "@/components/sections/FaqList";
import { FinalCta } from "@/components/sections/FinalCta";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { ServiceGrid } from "@/components/sections/ServiceCard";
import { JsonLd } from "@/components/site/JsonLd";
import { areaLandingPages } from "@/config/areas";
import { liveTransportPolicy } from "@/config/rules";
import { publicServices } from "@/lib/catalog";
import { buildMetadata, faqSchema } from "@/lib/seo";
import type { FaqItem } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return areaLandingPages().map((a) => ({ slug: a.slug }));
}

function findArea(slug: string) {
  return areaLandingPages().find((a) => a.slug === slug);
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const area = findArea(slug);
  if (!area) return {};
  return buildMetadata({
    title: `Jasa Cuci Sofa, Kasur, dan Karpet di ${area.name}`,
    description: `Cuci sofa, kasur, karpet, dan jok mobil panggilan di ${area.name}. ${area.intro?.split(". ")[0] ?? ""}.`.slice(0, 158),
    path: `/area-layanan/${area.slug}`,
  });
}

export default async function AreaPage({ params }: Props) {
  const { slug } = await params;
  const area = findArea(slug);
  if (!area) notFound();
  const faqs: FaqItem[] = [
    { q: `Apakah ada biaya transport ke ${area.name}?`, a: liveTransportPolicy.customerNote },
    {
      q: `Kapan jadwal di ${area.name} bisa dipastikan?`,
      a: "Admin membalas WhatsApp pada jam kerja dan memberi tahu jadwal yang masih kosong. Untuk akhir pekan, sebaiknya pesan lebih awal.",
    },
  ];

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Area Layanan", path: "/area-layanan" },
          { name: area.name, path: `/area-layanan/${area.slug}` },
        ]}
      />
      <section className="container pb-14 pt-6 lg:pb-16 lg:pt-10">
        <h1 className="text-4xl sm:text-5xl">Cuci Sofa, Kasur, dan Karpet di {area.name}</h1>
        {area.intro && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-muted">{area.intro}</p>}
        {area.districts.length > 0 && (
          <p className="mt-4 text-sm text-ink-muted">
            <span className="font-semibold text-ink">Wilayah yang dilayani:</span> {area.districts.join(", ")}.
          </p>
        )}
        {area.notes && area.notes.length > 0 && (
          <ul className="prose-hc mt-6 max-w-3xl">
            {area.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </section>
      <section className="section bg-paper" aria-labelledby="layanan-area">
        <div className="container">
          <SectionHeading id="layanan-area" title={`Layanan di ${area.name}`} />
          <ServiceGrid services={publicServices()} />
        </div>
      </section>
      <section className="section" aria-labelledby="faq-area">
        <div className="container grid gap-6 lg:grid-cols-12">
          <h2 id="faq-area" className="text-2xl lg:col-span-4">
            Pertanyaan tentang layanan di {area.name}
          </h2>
          <div className="lg:col-span-8">
            <FaqList faqs={faqs} />
          </div>
        </div>
      </section>
      <FinalCta />
      <JsonLd data={faqSchema(faqs)} />
    </>
  );
}
