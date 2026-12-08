/**
 * GA4-compatible event tracking (master spec §24). Never sends personal data:
 * params are whitelisted to non-identifying keys and string values that look
 * like phone numbers or e-mails are dropped.
 */
export type AnalyticsEvent =
  | "view_service"
  | "select_service"
  | "click_whatsapp"
  | "add_to_cart"
  | "begin_booking"
  | "submit_booking"
  | "generate_lead"
  | "request_quotation"
  | "booking_confirmed"
  | "purchase";

type ParamValue = string | number | boolean | undefined;

const ALLOWED_PARAMS = new Set([
  "service_id",
  "service_name",
  "item_id",
  "item_name",
  "item_category",
  "location", // page area, not the customer's address
  "placement",
  "value",
  "currency",
  "quantity",
  "items_count",
  "booking_reference",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
]);

const PII_PATTERNS = [/@/, /(\+?62|0)8\d{7,12}/, /\d{9,}/];

export function sanitizeParams(params: Record<string, ParamValue> = {}): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!ALLOWED_PARAMS.has(key) || value === undefined) continue;
    if (typeof value === "string") {
      const compact = value.replace(/[\s-]/g, "");
      if (PII_PATTERNS.some((re) => re.test(compact))) continue;
      out[key] = value.slice(0, 100);
    } else {
      out[key] = value;
    }
  }
  return out;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackEvent(name: AnalyticsEvent, params?: Record<string, ParamValue>): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, { ...sanitizeParams({ ...getAttribution(), ...params }) });
}

/* -------------------------------------------------------------------------- */
/* UTM attribution — first touch per browser session                           */
/* -------------------------------------------------------------------------- */

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type Attribution = Partial<Record<(typeof UTM_KEYS)[number], string>>;
const STORAGE_KEY = "hc_attribution";

export function parseUtm(search: string): Attribution {
  const params = new URLSearchParams(search);
  const out: Attribution = {};
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) out[key] = v.slice(0, 100);
  }
  return out;
}

export function captureAttribution(search: string): void {
  if (typeof window === "undefined") return;
  try {
    const utm = parseUtm(search);
    if (Object.keys(utm).length > 0 && !sessionStorage.getItem(STORAGE_KEY)) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(utm));
    }
  } catch {
    // storage unavailable (private mode) — attribution is best-effort
  }
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}") as Attribution;
  } catch {
    return {};
  }
}
