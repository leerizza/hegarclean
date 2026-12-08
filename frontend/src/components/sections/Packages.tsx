import { bundleValue, subscriptionValue } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { BundlePackage, SubscriptionPlan } from "@/data/packages";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";

function ProposedBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">usulan</span>;
}

/** Bundles are drafts today; shown only in preview, or once the owner approves them. */
export function PackageGrid({ bundles }: { bundles: BundlePackage[] }) {
  return (
    <ul className="grid border-b border-line md:grid-cols-2 md:gap-x-12">
      {bundles.map((b) => {
        const value = bundleValue(b);
        return (
          <li key={b.id} className="flex flex-col border-t border-line py-5">
            <h3 className="text-lg">
              {b.name}
              <ProposedBadge show={b.approval !== "approved"} />
            </h3>
            <p className="mt-1 flex-1 text-sm text-ink-muted">{b.description}</p>
            <p className="num mt-3 text-2xl font-extrabold">{formatRupiah(b.price)}</p>
            {/* Savings only when computed from approved individual prices. */}
            {value.savings !== null && value.individualTotal !== null && (
              <p className="text-sm text-wa-dark">
                Lebih murah {formatRupiah(value.savings)} dari harga satuan {formatRupiah(value.individualTotal)}
              </p>
            )}
            <WhatsAppLink
              placement={`package_${b.id}`}
              message={`Halo Hegar Clean, saya mau tanya jadwal untuk ${b.name} (${formatRupiah(b.price)}).`}
              className="btn-outline mt-4 self-start"
            >
              Tanya paket ini
            </WhatsAppLink>
          </li>
        );
      })}
    </ul>
  );
}

/** Monthly plans as one comparison table: the numbers line up instead of hiding in six cards. */
export function SubscriptionGrid({ plans }: { plans: SubscriptionPlan[] }) {
  return (
    <table className="w-full text-left text-sm">
      <thead className="hidden border-b-2 border-ink text-xs text-ink-muted md:table-header-group">
        <tr>
          <th scope="col" className="py-2 pr-4 font-semibold">
            Paket
          </th>
          <th scope="col" className="py-2 pr-4 font-semibold">
            Jadwal
          </th>
          <th scope="col" className="py-2 pr-4 text-right font-semibold">
            Harga per bulan
          </th>
          <th scope="col" className="py-2">
            <span className="sr-only">Pesan</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {plans.map((p) => {
          const value = subscriptionValue(p);
          return (
            <tr key={p.id} className="grid grid-cols-[1fr_auto] gap-x-4 border-t border-line py-4 md:table-row md:py-0">
              <th scope="row" className="text-base font-extrabold md:py-4 md:pr-4">
                {p.name}
                <ProposedBadge show={p.approval !== "approved"} />
              </th>
              <td className="col-start-1 text-ink-muted md:py-4 md:pr-4">
                {p.visitsPerMonth}× kunjungan sebulan, {p.hoursPerVisit} jam per kunjungan
              </td>
              <td className="num col-start-2 row-span-2 row-start-1 text-right md:py-4 md:pr-4">
                <span className="text-lg font-extrabold">{formatRupiah(p.price)}</span>
                {value.savings !== null && (
                  <span className="block text-xs text-wa-dark">{formatRupiah(value.savings)} lebih murah dari pesan satuan</span>
                )}
              </td>
              <td className="col-span-2 pt-3 md:py-4 md:pt-4 md:text-right">
                <WhatsAppLink
                  placement={`subscription_${p.id}`}
                  message={`Halo Hegar Clean, saya mau tanya langganan ${p.name} (${formatRupiah(p.price)} per bulan).`}
                  className="link text-sm"
                >
                  Tanya lewat WhatsApp
                </WhatsAppLink>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
