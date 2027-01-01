import Image from "next/image";
import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { TrackServiceView } from "@/components/site/TrackView";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { liveTransportPolicy, minimumOrderRules } from "@/config/rules";
import { portfolio } from "@/data/testimonials";
import { isServicePublic, relatedServices, startingPrice, startingPriceSuffix } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { faqSchema, serviceSchema } from "@/lib/seo";
import type { Service } from "@/lib/types";
import { templates } from "@/lib/whatsapp";
import { BeforeAfterList } from "./BeforeAfterList";
import { FaqList } from "./FaqList";
import { FinalCta } from "./FinalCta";
import { PriceTable } from "./PriceTable";
import { ServiceGrid } from "./ServiceCard";

export function ServiceDetail({ service }: { service: Service }) {
  const price = startingPrice(service);
  const related = relatedServices(service);
  const jobs = portfolio.filter((p) => p.serviceId === service.id);
  const message = templates.service(service.name, price, startingPriceSuffix(service));
  const minimum = minimumOrderRules[service.minimumOrderCategory];

  return (
    <>
      {!isServicePublic(service) && (
        <p className="bg-amber-100 py-2 text-center text-sm font-semibold text-amber-900">
          Pratinjau draf: layanan dan harga usulan ini belum tampil untuk publik.
        </p>
      )}
      <Breadcrumbs items={[{ name: "Layanan", path: "/jasa-cleaning" }, { name: service.name, path: service.path }]} />

      {/* Hero: what it is and what it costs, side by side. */}
      <section className="container grid gap-10 pb-14 pt-6 lg:grid-cols-12 lg:pb-20 lg:pt-10">
        <div className="lg:col-span-6">
          <h1 className="text-4xl leading-tight sm:text-5xl">Jasa {service.name} Panggilan di Bandung</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">{service.summary}</p>
          {price !== null && (
            <p className="mt-6 text-ink-muted">
              Mulai <span className="num text-3xl font-extrabold text-ink">{formatRupiah(price)}</span>
              {startingPriceSuffix(service)}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <WhatsAppLink placement="service_hero" serviceId={service.id} message={message} className="btn-wa h-12 px-6 text-base">
              <WhatsAppIcon /> Pesan lewat WhatsApp
            </WhatsAppLink>
            <Link href="/harga#estimasi" className="btn-outline h-12 px-6 text-base">
              Hitung perkiraan biaya
            </Link>
          </div>
          {service.estimatedDuration && (
            <p className="mt-5 text-sm text-ink-muted">
              <span className="font-semibold text-ink">Lama pengerjaan:</span> {service.estimatedDuration}
            </p>
          )}
          {service.image && (
            <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded bg-paper">
              <Image src={service.image.src} alt={service.image.alt} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 lg:col-start-8" aria-labelledby="harga-layanan">
          <div className="rounded border border-line bg-paper p-5 sm:p-6">
            <h2 id="harga-layanan" className="mb-3 text-xl">
              Harga {service.name.toLowerCase()}
            </h2>
            <PriceTable service={service} />
            <dl className="mt-5 space-y-3 border-t-2 border-ink pt-4 text-sm leading-relaxed">
              <div>
                <dt className="font-bold">Minimal pemesanan</dt>
                <dd className="text-ink-muted">
                  {formatRupiah(minimum.amount)} per kunjungan di satu alamat, dihitung dari total layanan. Boleh digabung dengan layanan lain.
                </dd>
              </div>
              <div>
                <dt className="font-bold">Biaya transport</dt>
                <dd className="text-ink-muted">{liveTransportPolicy.customerNote}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>

      <section className="section bg-paper" aria-labelledby="tentang-layanan">
        <div className="container grid gap-10 lg:grid-cols-12">
          <div className="prose-hc lg:col-span-6">
            <h2 id="tentang-layanan" className="!mt-0">
              Tentang layanan ini
            </h2>
            {service.description.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-5 lg:col-start-8 lg:grid-cols-1">
            {service.inclusions.length > 0 && (
              <div>
                <h3 className="mb-3 text-base">Termasuk</h3>
                <ul className="space-y-2 text-sm">
                  {service.inclusions.map((i) => (
                    <li key={i} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-wa-dark" aria-hidden="true" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {service.exclusions.length > 0 && (
              <div>
                <h3 className="mb-3 text-base">Tidak termasuk</h3>
                <ul className="space-y-2 text-sm text-ink-muted">
                  {service.exclusions.map((i) => (
                    <li key={i} className="flex gap-2">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {jobs.length > 0 && (
        <section className="section" aria-labelledby="hasil-layanan">
          <div className="container">
            <h2 id="hasil-layanan" className="mb-6 text-2xl">
              Hasil {service.name.toLowerCase()}
            </h2>
            <BeforeAfterList items={jobs} />
            <p className="mt-6 text-sm text-ink-muted">Hasil bisa berbeda tergantung bahan, jenis noda, dan usia noda.</p>
          </div>
        </section>
      )}

      {service.faqs.length > 0 && (
        <section className="section" aria-labelledby="faq-layanan">
          <div className="container grid gap-6 lg:grid-cols-12">
            <h2 id="faq-layanan" className="text-2xl lg:col-span-4">
              Pertanyaan seputar {service.name.toLowerCase()}
            </h2>
            <div className="lg:col-span-8">
              <FaqList faqs={service.faqs} />
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section pt-0" aria-labelledby="layanan-terkait">
          <div className="container">
            <h2 id="layanan-terkait" className="mb-4 text-2xl">
              Layanan lain
            </h2>
            <ServiceGrid services={related} />
          </div>
        </section>
      )}

      <FinalCta message={message} serviceId={service.id} title={`Tanya jadwal ${service.name.toLowerCase()}`} />

      <TrackServiceView serviceId={service.id} serviceName={service.name} />
      <JsonLd data={serviceSchema(service)} />
      {service.faqs.length > 0 && <JsonLd data={faqSchema(service.faqs)} />}
    </>
  );
}
