"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

export function TrackServiceView({ serviceId, serviceName }: { serviceId: string; serviceName: string }) {
  useEffect(() => {
    trackEvent("service_page_view", { service_id: serviceId, service_name: serviceName });
  }, [serviceId, serviceName]);
  return null;
}
