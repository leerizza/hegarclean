/**
 * GA4-compatible event tracking (master spec §24). Never sends personal data:
 * params are whitelisted to non-identifying keys and string values that look
 * like phone numbers or e-mails are dropped.
 */
export type AnalyticsEvent =
  | "service_page_view"
  | "select_service"
  | "whatsapp_click"
  | "phone_click"
  | "add_to_cart"
  | "booking_start"
  | "price_calculator_complete"
  | "booking_submit"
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
  "ai_source",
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
  window.gtag("event", name, { ...sanitizeParams({ ...getAttribution(), ...getAiSource(), ...params }) });
}

/**
 * Track an event at most once per page view (e.g. the calculator reaching a
 * valid quote, or the first item added), so re-renders cannot double count.
 */
const firedOnce = new Set<string>();
export function trackOnce(key: string, name: AnalyticsEvent, params?: Record<string, ParamValue>): void {
  const id = `${typeof window === "undefined" ? "" : window.location.pathname}:${key}`;
  if (firedOnce.has(id)) return;
  firedOnce.add(id);
  trackEvent(name, params);
}

/* -------------------------------------------------------------------------- */
/* Internal traffic                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Inline GA4 setup. Opening any page once with ?hc_internal=1 marks this browser
 * as the owner's/team's (?hc_internal=0 undoes it) and turns GA4 off there with
 * Google's ga-disable flag, so no hit is sent at all. Tagging hits with
 * traffic_type instead does not work here: neither gtag('set') nor a config
 * parameter reached GA4 in production. Per device rather than per IP: Indonesian
 * ISP addresses change and are shared.
 */
export function gaInitSnippet(gaId: string): string {
  return (
    "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
    "try{var hcI=new URLSearchParams(location.search).get('hc_internal');" +
    "if(hcI==='1')localStorage.setItem('hc_internal','1');" +
    "if(hcI==='0')localStorage.removeItem('hc_internal');" +
    `if(localStorage.getItem('hc_internal')==='1')window[${JSON.stringify(`ga-disable-${gaId}`)}]=true;}catch(e){}` +
    "gtag('js',new Date());" +
    `gtag('config',${JSON.stringify(gaId)},{allow_google_signals:false,allow_ad_personalization_signals:false});`
  );
}

/* -------------------------------------------------------------------------- */
/* AI assistant referrals                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Referrer hosts of search-enabled AI assistants. Only visits that arrive with
 * a referrer (or utm_source) are identifiable: many AI-originated visits come
 * without one and show up as direct traffic, so this undercounts.
 */
const AI_REFERRERS: [RegExp, string][] = [
  [/(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$/, "chatgpt"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/^gemini\.google\.com$|^bard\.google\.com$/, "gemini"],
  [/^copilot\.microsoft\.com$|(^|\.)copilot\.cloud\.microsoft$/, "copilot"],
  [/(^|\.)claude\.ai$/, "claude"],
  [/(^|\.)meta\.ai$/, "meta_ai"],
  [/(^|\.)deepseek\.com$/, "deepseek"],
];

/** Name of the AI assistant a visit came from, from the referrer URL or utm_source; null if none. */
export function aiSourceFrom(referrer: string, utmSource?: string): string | null {
  const candidates: string[] = [];
  try {
    if (referrer) candidates.push(new URL(referrer).hostname.toLowerCase());
  } catch {
    // malformed referrer
  }
  if (utmSource) candidates.push(utmSource.toLowerCase().replace(/^https?:\/\//, "").split("/")[0] ?? "");
  for (const host of candidates) {
    for (const [re, name] of AI_REFERRERS) if (re.test(host)) return name;
  }
  return null;
}

const AI_KEY = "hc_ai_source";

function getAiSource(): { ai_source?: string } {
  try {
    const v = sessionStorage.getItem(AI_KEY);
    return v ? { ai_source: v } : {};
  } catch {
    return {};
  }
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

export function captureAttribution(search: string, referrer = ""): void {
  if (typeof window === "undefined") return;
  try {
    const utm = parseUtm(search);
    if (Object.keys(utm).length > 0 && !sessionStorage.getItem(STORAGE_KEY)) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(utm));
    }
    const ai = aiSourceFrom(referrer, utm.utm_source);
    if (ai && !sessionStorage.getItem(AI_KEY)) sessionStorage.setItem(AI_KEY, ai);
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
