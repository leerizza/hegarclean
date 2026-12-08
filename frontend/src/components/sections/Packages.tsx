import { bundleValue, subscriptionValue } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";
import type { BundlePackage, SubscriptionPlan } from "@/data/packages";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";

function ProposedBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">usulan</span>;
}

export function PackageGrid({ bundles }: { bundles: BundlePackage[] }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {bundles.map((b) => {
        const value = bundleValue(b);
        return (
          <li key={b.id} className="card flex flex-col">
            <h3 className="text-lg font-bold">
              {b.name}
              <ProposedBadge show={b.approval !== "approved"} />
            </h3>
            <p className="mt-1 flex-1 text-sm text-ink-muted">{b.description}</p>
            <p className="mt-4 font-heading text-2xl font-bold">{formatRupiah(b.price)}</p>
            {/* Savings only when computed from approved individual prices. */}
            {value.savings !== null && value.individualTotal !== null && (
              <p className="text-sm text-wa-dark">
                Hemat {formatRupiah(value.savings)} dari harga satuan {formatRupiah(value.individualTotal)}
              </p>
            )}
            <WhatsAppLink
              placement={`package_${b.id}`}
              message={`Halo Hegar Clean, saya tertarik dengan ${b.name} (${formatRupiah(b.price)}). Mohon info jadwalnya.`}
              className="btn-outline mt-4"
            >
              Pesan paket
            </WhatsAppLink>
          </li>
        );
      })}
    </ul>
  );
}

export function SubscriptionGrid({ plans }: { plans: SubscriptionPlan[] }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {plans.map((p) => {
        const value = subscriptionValue(p);
        return (
          <li key={p.id} className="card flex flex-col">
            <h3 className="text-lg font-bold">
              {p.name}
              <ProposedBadge show={p.approval !== "approved"} />
            </h3>
            <p className="mt-1 flex-1 text-sm text-ink-muted">
              {p.visitsPerMonth}× kunjungan per bulan, {p.hoursPerVisit} jam per kunjungan
            </p>
            <p className="mt-4 font-heading text-2xl font-bold">
              {formatRupiah(p.price)}
              <span className="font-sans text-sm font-normal text-ink-muted">/bulan</span>
            </p>
            {value.savings !== null && (
              <p className="text-sm text-wa-dark">Hemat {formatRupiah(value.savings)} dibanding pesan satuan</p>
            )}
            <WhatsAppLink
              placement={`subscription_${p.id}`}
              message={`Halo Hegar Clean, saya tertarik langganan ${p.name} (${formatRupiah(p.price)}/bulan). Mohon infonya.`}
              className="btn-outline mt-4"
            >
              Tanya langganan
            </WhatsAppLink>
          </li>
        );
      })}
    </ul>
  );
}
