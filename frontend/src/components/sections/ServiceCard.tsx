import Link from "next/link";
import { startingPrice, startingPriceSuffix } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { Service } from "@/lib/types";

export function servicePriceLabel(service: Service): string {
  const price = startingPrice(service);
  if (price === null) return "Tanyakan harga";
  return `mulai ${formatRupiah(price)}${startingPriceSuffix(service)}`;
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

/** Compact list: name and starting price only. */
export function ServiceLinks({ services }: { services: Service[] }) {
  return (
    <ul className="grid border-b border-line text-sm md:grid-cols-2 md:gap-x-12">
      {services.map((s) => (
        <li key={s.id} className="border-t border-line">
          <Link href={s.path} className="flex items-baseline justify-between gap-4 py-3 hover:text-brand">
            <span className="min-w-0 font-semibold">{s.name}</span>
            <span className="num shrink-0 text-ink-muted">{servicePriceLabel(s)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ServiceGrid({ services, columns = 2 }: { services: Service[]; columns?: 2 | 3 }) {
  return (
    <ul className={`grid border-b border-line ${columns === 3 ? "lg:grid-cols-3 lg:gap-x-10" : "md:grid-cols-2 md:gap-x-12"}`}>
      {services.map((s) => (
        <li key={s.id}>
          <ServiceRow service={s} />
        </li>
      ))}
    </ul>
  );
}
