import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { startingPrice, unitSuffix, visiblePrices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { Service } from "@/lib/types";

export function ServiceCard({ service }: { service: Service }) {
  const price = startingPrice(service);
  const cheapest = visiblePrices(service).find((p) => p.amount === price);
  return (
    <article className="card flex h-full flex-col transition-shadow hover:shadow-md">
      <h3 className="text-xl font-bold">
        <Link href={service.path} className="after:absolute after:inset-0 focus:outline-none">
          {service.name}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{service.summary}</p>
      <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
        <p className="text-sm text-ink-muted">
          {price !== null ? (
            <>
              Mulai dari{" "}
              <span className="font-heading text-lg font-bold text-ink">
                {formatRupiah(price)}
                {cheapest && <span className="text-sm font-normal text-ink-muted">{unitSuffix(cheapest)}</span>}
              </span>
            </>
          ) : (
            "Harga via konsultasi"
          )}
        </p>
        <ArrowRight className="h-5 w-5 text-brand" aria-hidden="true" />
      </div>
    </article>
  );
}

export function ServiceGrid({ services }: { services: Service[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {services.map((s) => (
        <li key={s.id} className="relative">
          <ServiceCard service={s} />
        </li>
      ))}
    </ul>
  );
}
