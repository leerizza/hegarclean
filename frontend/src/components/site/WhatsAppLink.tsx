"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { buildWhatsAppUrl, templates } from "@/lib/whatsapp";

interface Props {
  message?: string;
  /** Where on the page the link sits, for click attribution (e.g. "hero", "sticky_mobile"). */
  placement: string;
  serviceId?: string;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}

export function WhatsAppLink({ message, placement, serviceId, className, children, ariaLabel }: Props) {
  return (
    <a
      href={buildWhatsAppUrl(message ?? templates.general())}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={ariaLabel}
      data-testid={`wa-${placement}`}
      onClick={() => trackEvent("whatsapp_click", { placement, service_id: serviceId })}
    >
      {children}
    </a>
  );
}
