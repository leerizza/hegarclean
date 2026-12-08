import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { env } from "@/config/env";
import { site } from "@/config/site";
import "./globals.css";

const body = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `Jasa Cuci Sofa, Kasur, dan Karpet Bandung | ${site.name}`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  formatDetection: { telephone: false },
  verification: {
    ...(env.gscVerification ? { google: env.gscVerification } : {}),
    ...(env.bingVerification ? { other: { "msvalidate.01": env.bingVerification } } : {}),
  },
  ...(env.noindex ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = {
  themeColor: "#216D93",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={body.variable}>
      <body>{children}</body>
    </html>
  );
}
