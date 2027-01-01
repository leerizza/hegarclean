"use client";

import Script from "next/script";
import { useEffect } from "react";
import { captureAttribution, gaInitSnippet } from "@/lib/analytics";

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
      <Script id="ga4-init" strategy="afterInteractive">
        {gaInitSnippet(gaId)}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
    </>
  );
}
