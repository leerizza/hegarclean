import Link from "next/link";
import type { Metadata } from "next";
import { SiteChrome } from "@/components/site/SiteChrome";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
  robots: { index: false, follow: true },
};

// Rendered inside the root layout only (outside the (site) group), so it brings the site chrome itself.
export default function NotFound() {
  return (
    <SiteChrome>
      <section className="container flex min-h-[60vh] flex-col items-start justify-center py-16">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 text-4xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-3 max-w-xl text-ink-muted">
          Halaman yang Anda cari mungkin sudah dipindahkan. Coba mulai dari
          daftar layanan atau hubungi kami.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/jasa-cleaning" className="btn-primary">
            Lihat layanan
          </Link>
          <WhatsAppLink placement="not_found" className="btn-outline">
            Tanya via WhatsApp
          </WhatsAppLink>
        </div>
      </section>
    </SiteChrome>
  );
}
