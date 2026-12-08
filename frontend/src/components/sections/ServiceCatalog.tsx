"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Service, ServiceCategory } from "@/lib/types";

export interface CatalogCard {
  service: Pick<Service, "id" | "name" | "summary" | "path" | "category">;
  priceLabel: string;
}

/** Client-side search + category filter. All cards are server-rendered, so the list is indexable without JS. */
export function ServiceCatalog({ cards, categories }: { cards: CatalogCard[]; categories: ServiceCategory[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const usedCategories = categories.filter((c) => cards.some((x) => x.service.category === c.id));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter(
      (c) =>
        (category === "all" || c.service.category === category) &&
        (!q || c.service.name.toLowerCase().includes(q) || c.service.summary.toLowerCase().includes(q)),
    );
  }, [cards, query, category]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Cari layanan</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            className="input pl-9"
            placeholder="Cari layanan, misalnya sofa atau kasur"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {usedCategories.length > 1 && (
          <div role="group" aria-label="Filter kategori" className="flex flex-wrap gap-2">
            {[{ id: "all", name: "Semua" }, ...usedCategories].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`rounded border px-3 py-2 text-sm font-semibold ${
                  category === c.id ? "border-ink bg-ink text-white" : "border-line-strong text-ink-muted hover:border-ink hover:text-ink"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded border border-dashed border-line-strong p-8 text-center text-ink-muted" role="status">
          Tidak ada layanan yang cocok. Coba kata lain atau tanyakan langsung lewat WhatsApp.
        </p>
      ) : (
        <ul className="grid border-b border-line md:grid-cols-2 md:gap-x-12">
          {filtered.map(({ service, priceLabel }) => (
            <li key={service.id}>
              <article className="group relative flex h-full gap-4 border-t border-line py-5">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg">
                    <Link href={service.path} className="after:absolute after:inset-0 group-hover:text-brand">
                      {service.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{service.summary}</p>
                </div>
                <p className="num shrink-0 pt-1 text-right text-sm font-bold">{priceLabel}</p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
