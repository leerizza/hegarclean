import Link from "next/link";
import { verifiedAreas } from "@/config/areas";
import { site } from "@/config/site";
import { publicServices } from "@/lib/catalog";
import { PhoneLink } from "@/components/site/PhoneLink";

export function Footer() {
  const services = publicServices();
  return (
    <footer className="bg-ink pb-24 text-white/75 sm:pb-0">
      <div className="container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-lg font-extrabold text-white">{site.name}</p>
          <p className="mt-1 text-sm italic text-white/60">{site.tagline}</p>
          <p className="mt-4 text-sm leading-relaxed">{site.description}</p>
        </div>
        <div className="lg:col-span-3">
          <h2 className="mb-3 text-sm font-bold text-white">Layanan</h2>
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
                Daftar harga
              </Link>
            </li>
          </ul>
        </div>
        <div className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold text-white">Area layanan</h2>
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
        <div className="lg:col-span-3">
          <h2 className="mb-3 text-sm font-bold text-white">Kontak</h2>
          <address className="space-y-2 text-sm not-italic">
            <p>
              Telepon/WhatsApp{" "}
              <PhoneLink href={`tel:${site.phoneE164}`} placement="footer" className="num font-semibold text-white hover:underline">
                {site.phoneDisplay}
              </PhoneLink>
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
            <p>{site.openingHoursText}</p>
            <p className="text-white/60">
              Berbasis di {site.address.locality}, {site.address.subregion}. Tim datang ke lokasi pelanggan.
            </p>
          </address>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container pt-6 text-sm text-white/75">
          Hegar Clean adalah usaha jasa kebersihan yang dimiliki dan dikelola oleh Riza Gumelar.
        </p>
        <div className="container flex flex-col gap-3 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <ul className="flex gap-5">
            <li>
              <Link href="/tentang-kami" className="hover:text-white">
                Tentang Kami
              </Link>
            </li>
            <li>
              <Link href="/kebijakan-privasi" className="hover:text-white">
                Kebijakan Privasi
              </Link>
            </li>
            <li>
              <Link href="/syarat-ketentuan" className="hover:text-white">
                Syarat dan Ketentuan
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
