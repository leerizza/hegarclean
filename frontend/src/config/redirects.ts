/**
 * Permanent (308) redirects for legacy or renamed URLs. Data lives in
 * redirects.json so next.config.ts can load it without a TS runtime.
 *
 * The previous site was a single-page app: every section lived at "/" behind a
 * hash (#harga, #layanan…), which browsers never send to the server, so there
 * are no legacy paths to preserve today. Add an entry when a public URL is
 * renamed; never delete an entry once it has shipped.
 */
import data from "./redirects.json";

export interface Redirect {
  from: string;
  to: string;
}

export const redirects: Redirect[] = data;
