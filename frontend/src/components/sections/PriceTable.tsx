import { unitSuffix, visiblePrices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { Service } from "@/lib/types";

export function PriceTable({ service, caption }: { service: Service; caption?: string }) {
  const prices = visiblePrices(service);
  return (
    <table className="w-full text-left text-sm">
      {caption && <caption className="mb-3 text-left font-heading text-lg font-bold text-ink">{caption}</caption>}
      <thead className="sr-only">
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Harga</th>
        </tr>
      </thead>
      <tbody>
        {prices.map((p) => (
          <tr key={p.id} className="border-b border-slate-100 last:border-0">
            <th scope="row" className="py-3 pr-4 font-medium text-ink">
              {p.label}
              {p.approval !== "approved" && (
                <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">usulan</span>
              )}
            </th>
            <td className="whitespace-nowrap py-3 text-right font-heading font-bold text-ink">
              {p.model === "starting_at" && <span className="font-sans text-xs font-normal text-ink-muted">Mulai dari </span>}
              {formatRupiah(p.amount)}
              <span className="font-sans text-xs font-normal text-ink-muted">{unitSuffix(p)}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
