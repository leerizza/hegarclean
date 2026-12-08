import Image from "next/image";
import { site } from "@/config/site";
import { portfolio, testimonials } from "@/data/testimonials";
import { getServiceById } from "@/lib/catalog";
import { SectionHeading } from "./SectionHeading";

/**
 * Work photos and reviews. Shows only verified content (see data/testimonials.ts);
 * until there is some, it points to the business's own Instagram and Google Maps.
 */
export function Proof() {
  return (
    <section className="section" aria-labelledby="hasil-kerja">
      <div className="container">
        <SectionHeading
          id="hasil-kerja"
          title="Hasil pengerjaan dan ulasan"
          intro={`Foto pengerjaan kami unggah di Instagram ${site.instagram.handle}. Ulasan pelanggan bisa dibaca langsung di Google Maps.`}
        />

        {portfolio.length > 0 && (
          <ul className="mb-10 grid gap-8 md:grid-cols-2">
            {portfolio.map((p) => (
              <li key={p.title}>
                <div className="grid grid-cols-2 gap-2">
                  <figure>
                    <Image src={p.before.src} alt={p.before.alt} width={600} height={450} className="rounded object-cover" />
                    <figcaption className="mt-1 text-xs text-ink-muted">Sebelum</figcaption>
                  </figure>
                  <figure>
                    <Image src={p.after.src} alt={p.after.alt} width={600} height={450} className="rounded object-cover" />
                    <figcaption className="mt-1 text-xs text-ink-muted">Sesudah</figcaption>
                  </figure>
                </div>
                <p className="mt-2 font-bold">{p.title}</p>
              </li>
            ))}
          </ul>
        )}

        {testimonials.length > 0 && (
          <ul className="mb-10 grid gap-8 md:grid-cols-3">
            {testimonials.map((t) => (
              <li key={t.customerName + t.text} className="border-l-2 border-brand pl-4">
                <blockquote className="leading-relaxed">“{t.text}”</blockquote>
                <p className="mt-3 text-sm font-bold">
                  {t.customerName}, {t.area}
                  <span className="block font-normal text-ink-muted">{getServiceById(t.serviceId)?.name}</span>
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-outline">
            Lihat foto pengerjaan di Instagram
          </a>
          <a href={site.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn-outline">
            Baca ulasan di Google Maps
          </a>
        </div>
      </div>
    </section>
  );
}
