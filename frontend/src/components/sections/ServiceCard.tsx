import Link from "next/link";
import { startingPrice, unitSuffix, visiblePrices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { Service } from "@/lib/types";

export function servicePriceLabel(service: Service): string {
  const price = startingPrice(service);
  if (price === null) return "Tanyakan harga";
  const cheapest = visiblePrices(service).find((p) => p.amount === price);
  return `mulai ${formatRupiah(price)}${cheapest ? unitSuffix(cheapest) : ""}`;
}

/** One row of the service list: name and summary on the left, starting price on the right. */
export function ServiceRow({ service }: { service: Service }) {
  return (
    <article className="group relative flex h-full gap-4 border-t border-line py-5">
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-extrabold">
          <Link href={service.path} className="after:absolute after:inset-0 group-hover:text-brand">
            {service.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">{service.summary}</p>
      </div>
      <p className="num shrink-0 pt-1 text-right text-sm font-bold text-ink">{servicePriceLabel(service)}</p>
    </article>
  );
}

export function ServiceGrid({ services }: { services: Service[] }) {
  return (
    <ul className="grid border-b border-line md:grid-cols-2 md:gap-x-12">
      {services.map((s) => (
        <li key={s.id}>
          <ServiceRow service={s} />
        </li>
      ))}
    </ul>
  );
}
