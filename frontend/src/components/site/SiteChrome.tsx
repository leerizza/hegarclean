import { Analytics } from "@/components/site/Analytics";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { MobileCtaBar } from "@/components/site/MobileCtaBar";
import { env } from "@/config/env";
import { mainNav } from "@/config/navigation";
import { organizationSchema } from "@/lib/seo";

/** Public website chrome. The admin dashboard (/admin) has its own layout. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Langsung ke konten
      </a>
      <Header nav={mainNav()} />
      <main id="konten">{children}</main>
      <Footer />
      <MobileCtaBar />
      <JsonLd data={organizationSchema()} />
      <Analytics gaId={env.gaId} />
    </>
  );
}
