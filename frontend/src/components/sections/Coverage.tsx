import Link from "next/link";
import { verifiedAreas } from "@/config/areas";
import { liveTransportPolicy } from "@/config/rules";
import { SectionHeading } from "./SectionHeading";

export function Coverage() {
  return (
    <section className="section" aria-labelledby="area-layanan">
      <div className="container">
        <SectionHeading
          id="area-layanan"
          title="Area layanan"
          intro={`Tim berangkat dari Sariwangi, Parongpong. ${liveTransportPolicy.customerNote}`}
        />
        <ul className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          {verifiedAreas().map((a) => (
            <li key={a.slug} className="text-lg font-bold">
              {a.landingPage ? (
                <Link href={`/area-layanan/${a.slug}`} className="link">
                  {a.name}
                </Link>
              ) : (
                a.name
              )}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-muted">
          Alamat di luar daftar ini? Tanyakan dulu lewat WhatsApp, atau{" "}
          <Link href="/area-layanan" className="link">
            lihat rincian area
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
