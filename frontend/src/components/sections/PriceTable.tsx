import { unitSuffix, visiblePrices } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { Service } from "@/lib/types";

export function PriceTable({ service, caption }: { service: Service; caption?: string }) {
  const prices = visiblePrices(service);
  return (
    <table className="w-full text-left text-sm">
      {caption && <caption className="mb-2 text-left text-lg font-extrabold text-ink">{caption}</caption>}
      <thead className="sr-only">
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Harga</th>
        </tr>
      </thead>
      <tbody>
        {prices.map((p) => (
          <tr key={p.id} className="border-t border-line">
            <th scope="row" className="py-2.5 pr-4 font-medium text-ink">
              {p.label}
              {p.approval !== "approved" && (
                <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">usulan</span>
              )}
            </th>
            <td className="num whitespace-nowrap py-2.5 text-right font-bold text-ink">
              {p.model === "starting_at" && <span className="text-xs font-normal text-ink-muted">mulai </span>}
              {formatRupiah(p.amount)}
              <span className="text-xs font-normal text-ink-muted">{unitSuffix(p)}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
