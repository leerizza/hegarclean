import Image from "next/image";
import { Star } from "lucide-react";
import { site } from "@/config/site";
import { portfolio, testimonials } from "@/data/testimonials";
import { getServiceById } from "@/lib/catalog";
import { SectionHeading } from "./SectionHeading";

/** Before/after + testimonials. Shows only verified content; otherwise points to the real sources. */
export function Proof() {
  return (
    <section className="section bg-slate-50" aria-labelledby="hasil-kerja">
      <div className="container">
        <SectionHeading
          id="hasil-kerja"
          eyebrow="Hasil kerja & ulasan"
          title="Lihat hasil dan ulasan pelanggan kami"
          intro="Kami hanya menampilkan foto hasil kerja tim sendiri dan ulasan dari pelanggan yang setuju dikutip."
        />

        {portfolio.length > 0 && (
          <ul className="mb-10 grid gap-6 md:grid-cols-2">
            {portfolio.map((p) => (
              <li key={p.title} className="card">
                <div className="grid grid-cols-2 gap-2">
                  <figure>
                    <Image src={p.before.src} alt={p.before.alt} width={600} height={450} className="rounded-xl object-cover" />
                    <figcaption className="mt-1 text-xs text-ink-muted">Sebelum</figcaption>
                  </figure>
                  <figure>
                    <Image src={p.after.src} alt={p.after.alt} width={600} height={450} className="rounded-xl object-cover" />
                    <figcaption className="mt-1 text-xs text-ink-muted">Sesudah</figcaption>
                  </figure>
                </div>
                <p className="mt-3 font-semibold">{p.title}</p>
              </li>
            ))}
          </ul>
        )}

        {testimonials.length > 0 && (
          <ul className="mb-10 grid gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <li key={t.customerName + t.text} className="card">
                <blockquote className="text-sm leading-relaxed text-ink-muted">“{t.text}”</blockquote>
                <p className="mt-3 text-sm font-semibold">
                  {t.customerName} · {t.area}
                  <span className="block text-xs font-normal text-ink-muted">{getServiceById(t.serviceId)?.name}</span>
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <a href={site.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn-outline">
            <Star className="h-4 w-4" aria-hidden="true" /> Baca ulasan di Google Maps
          </a>
          <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-outline">
            Foto hasil kerja di Instagram {site.instagram.handle}
          </a>
        </div>
      </div>
    </section>
  );
}
