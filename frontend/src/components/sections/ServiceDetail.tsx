import Image from "next/image";
import Link from "next/link";
import { Check, Clock, X } from "lucide-react";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { TrackServiceView } from "@/components/site/TrackView";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { liveTransportPolicy, minimumOrderRules } from "@/config/rules";
import { isServicePublic, relatedServices, startingPrice } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import { faqSchema, serviceSchema } from "@/lib/seo";
import type { Service } from "@/lib/types";
import { templates } from "@/lib/whatsapp";
import { FaqList } from "./FaqList";
import { FinalCta } from "./FinalCta";
import { PriceTable } from "./PriceTable";
import { ServiceGrid } from "./ServiceCard";

export function ServiceDetail({ service }: { service: Service }) {
  const price = startingPrice(service);
  const related = relatedServices(service);
  const message = templates.service(service.name, price);
  const minimum = minimumOrderRules[service.minimumOrderCategory];

  return (
    <>
      {!isServicePublic(service) && (
        <p className="bg-amber-100 py-2 text-center text-sm font-semibold text-amber-900">
          Pratinjau draf — layanan dan harga usulan ini belum tampil untuk publik.
        </p>
      )}
      <Breadcrumbs items={[{ name: "Layanan", path: "/jasa-cleaning" }, { name: service.name, path: service.path }]} />

      <section className="container grid gap-10 py-8 lg:grid-cols-2 lg:py-12">
        <div>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">Jasa {service.name} Panggilan di Bandung</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">{service.summary}</p>
          {price !== null && (
            <p className="mt-6 text-ink-muted">
              Mulai dari <span className="font-heading text-3xl font-bold text-ink">{formatRupiah(price)}</span>
            </p>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <WhatsAppLink placement="service_hero" serviceId={service.id} message={message} className="btn-wa h-12 px-7 text-base">
              <WhatsAppIcon /> Pesan {service.name}
            </WhatsAppLink>
            <Link href="/harga#estimasi" className="btn-outline h-12 px-7 text-base">
              Hitung estimasi
            </Link>
          </div>
          {service.estimatedDuration && (
            <p className="mt-5 flex items-center gap-2 text-sm text-ink-muted">
              <Clock className="h-4 w-4" aria-hidden="true" /> Estimasi pengerjaan: {service.estimatedDuration}
            </p>
          )}
        </div>
        {service.image && (
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-slate-200">
            <Image src={service.image.src} alt={service.image.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        )}
      </section>

      <section className="section bg-slate-50" aria-labelledby="harga-layanan">
        <div className="container grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 id="harga-layanan" className="mb-4 text-2xl font-bold">
              Harga {service.name}
            </h2>
            <div className="card">
              <PriceTable service={service} />
            </div>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-ink-muted lg:col-span-2">
            <div className="card">
              <h3 className="mb-1 font-bold text-ink">Minimum pemesanan</h3>
              <p>
                {formatRupiah(minimum.amount)} per kunjungan di satu alamat, dihitung dari total layanan. Boleh digabung dengan layanan lain.
              </p>
            </div>
            <div className="card">
              <h3 className="mb-1 font-bold text-ink">Transport</h3>
              <p>{liveTransportPolicy.customerNote}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="tentang-layanan">
        <div className="container grid gap-12 lg:grid-cols-2">
          <div className="prose-hc">
            <h2 id="tentang-layanan" className="!mt-0">
              Tentang layanan {service.name.toLowerCase()}
            </h2>
            {service.description.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
            {service.inclusions.length > 0 && (
              <div>
                <h3 className="mb-3 font-bold">Termasuk</h3>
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
                <h3 className="mb-3 font-bold">Tidak termasuk</h3>
                <ul className="space-y-2 text-sm">
                  {service.exclusions.map((i) => (
                    <li key={i} className="flex gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {service.faqs.length > 0 && (
        <section className="section bg-slate-50" aria-labelledby="faq-layanan">
          <div className="container max-w-3xl">
            <h2 id="faq-layanan" className="mb-6 text-2xl font-bold">
              Pertanyaan seputar {service.name.toLowerCase()}
            </h2>
            <FaqList faqs={service.faqs} />
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section" aria-labelledby="layanan-terkait">
          <div className="container">
            <h2 id="layanan-terkait" className="mb-6 text-2xl font-bold">
              Sering dipesan bersama
            </h2>
            <ServiceGrid services={related} />
          </div>
        </section>
      )}

      <FinalCta message={message} serviceId={service.id} title={`Pesan ${service.name.toLowerCase()} sekarang`} />

      <TrackServiceView serviceId={service.id} serviceName={service.name} />
      <JsonLd data={serviceSchema(service)} />
      {service.faqs.length > 0 && <JsonLd data={faqSchema(service.faqs)} />}
    </>
  );
}
