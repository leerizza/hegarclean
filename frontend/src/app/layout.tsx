import type { Metadata, Viewport } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@/components/site/Analytics";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { MobileCtaBar } from "@/components/site/MobileCtaBar";
import { env } from "@/config/env";
import { mainNav } from "@/config/navigation";
import { site } from "@/config/site";
import { organizationSchema } from "@/lib/seo";
import "./globals.css";

const heading = Outfit({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-heading", display: "swap" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `${site.name} — Jasa Cuci Sofa, Kasur & Karpet Bandung`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  formatDetection: { telephone: false },
  ...(env.gscVerification ? { verification: { google: env.gscVerification } } : {}),
  ...(env.noindex ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = {
  themeColor: "#0F52BA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${heading.variable} ${body.variable}`}>
      <body>
        <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
          Langsung ke konten
        </a>
        <Header nav={mainNav()} />
        <main id="konten">{children}</main>
        <Footer />
        <MobileCtaBar />
        <JsonLd data={organizationSchema()} />
        <Analytics gaId={env.gaId} />
      </body>
    </html>
  );
}
