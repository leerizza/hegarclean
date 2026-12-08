import { Plus } from "lucide-react";
import type { FaqItem } from "@/lib/types";

/** Native <details> keeps answers in the server HTML (indexable) and works without JS. */
export function FaqList({ faqs }: { faqs: FaqItem[] }) {
  return (
    <div className="border-b border-line">
      {faqs.map((f) => (
        <details key={f.q} className="group border-t border-line">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 font-bold text-ink [&::-webkit-details-marker]:hidden">
            {f.q}
            <Plus className="mt-0.5 h-5 w-5 shrink-0 text-brand transition-transform group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="max-w-2xl pb-5 leading-relaxed text-ink-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
