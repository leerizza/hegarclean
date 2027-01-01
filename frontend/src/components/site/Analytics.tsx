"use client";

import Script from "next/script";
import { useEffect } from "react";
import { INTERNAL_TRAFFIC_SNIPPET, captureAttribution } from "@/lib/analytics";

/**
 * GA4 loader. Disabled unless NEXT_PUBLIC_GA_ID is set. IP anonymisation is
 * default in GA4; ad personalisation signals are turned off.
 */
export function Analytics({ gaId }: { gaId: string }) {
  useEffect(() => {
    captureAttribution(window.location.search, document.referrer);
  }, []);

  if (!gaId) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${INTERNAL_TRAFFIC_SNIPPET}gtag('config',${JSON.stringify(gaId)},{allow_google_signals:false,allow_ad_personalization_signals:false});`}
      </Script>
    </>
  );
}
