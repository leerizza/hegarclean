import Link from "next/link";
import { verifiedAreas } from "@/config/areas";
import { site } from "@/config/site";
import { publicServices } from "@/lib/catalog";

export function Footer() {
  const services = publicServices();
  return (
    <footer className="bg-ink pb-24 text-slate-300 sm:pb-0">
      <div className="container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-heading text-lg font-bold text-white">{site.name}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">{site.description}</p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">Layanan</h2>
          <ul className="space-y-2 text-sm">
            {services.map((s) => (
              <li key={s.id}>
                <Link href={s.path} className="hover:text-white">
                  {s.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/harga" className="hover:text-white">
                Daftar Harga
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">Area Layanan</h2>
          <ul className="space-y-2 text-sm">
            {verifiedAreas().map((a) => (
              <li key={a.slug}>
                {a.landingPage ? (
                  <Link href={`/area-layanan/${a.slug}`} className="hover:text-white">
                    {a.name}
                  </Link>
                ) : (
                  a.name
                )}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">Kontak</h2>
          <address className="space-y-2 text-sm not-italic">
            <p>
              <a href={`tel:${site.phoneE164}`} className="hover:text-white">
                {site.phoneDisplay}
              </a>
            </p>
            <p>
              <a href={`mailto:${site.email}`} className="hover:text-white">
                {site.email}
              </a>
            </p>
            <p>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                Instagram {site.instagram.handle}
              </a>
            </p>
            <p className="text-slate-400">
              {site.address.streetAddress}, {site.address.locality}, {site.address.region} {site.address.postalCode}
            </p>
          </address>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="container flex flex-col gap-3 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <ul className="flex gap-5">
            <li>
              <Link href="/kebijakan-privasi" className="hover:text-white">
                Kebijakan Privasi
              </Link>
            </li>
            <li>
              <Link href="/syarat-ketentuan" className="hover:text-white">
                Syarat & Ketentuan
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
