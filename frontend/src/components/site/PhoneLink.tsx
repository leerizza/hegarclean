"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

/** tel: link that records a phone_click (placement only, never the number). */
export function PhoneLink({ href, placement, className, children }: { href: string; placement: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className} onClick={() => trackEvent("phone_click", { placement })}>
      {children}
    </a>
  );
}
