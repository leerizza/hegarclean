import Link from "next/link";
import { MapPin } from "lucide-react";
import { verifiedAreas } from "@/config/areas";
import { liveTransportPolicy } from "@/config/rules";
import { SectionHeading } from "./SectionHeading";

export function Coverage() {
  return (
    <section className="section" aria-labelledby="area-layanan">
      <div className="container">
        <SectionHeading
          id="area-layanan"
          eyebrow="Area layanan"
          title="Melayani Bandung Raya bagian utara & barat"
          intro={liveTransportPolicy.customerNote}
        />
        <ul className="flex flex-wrap gap-2">
          {verifiedAreas().map((a) => (
            <li key={a.slug}>
              {a.landingPage ? (
                <Link
                  href={`/area-layanan/${a.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-light px-4 py-2 text-sm font-medium text-brand hover:border-brand"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {a.name}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-sm text-ink-muted">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {a.name}
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-muted">
          Di luar area ini? <Link href="/area-layanan" className="font-semibold text-brand hover:underline">Lihat detail area</Link> atau tanyakan via WhatsApp.
        </p>
      </div>
    </section>
  );
}
