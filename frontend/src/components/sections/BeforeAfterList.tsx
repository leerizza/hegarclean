import Image from "next/image";
import type { PortfolioItem } from "@/data/testimonials";

/** Before/after photo pairs of real jobs (see data/testimonials.ts). */
export function BeforeAfterList({ items }: { items: PortfolioItem[] }) {
  return (
    <ul className="grid gap-8 md:grid-cols-2">
      {items.map((p) => (
        <li key={p.title}>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Sebelum", photo: p.before },
              { label: "Sesudah", photo: p.after },
            ].map(({ label, photo }) => (
              <figure key={label}>
                <Image src={photo.src} alt={photo.alt} width={640} height={480} className="aspect-[4/3] w-full rounded object-cover" />
                <figcaption className="mt-1 text-xs text-ink-muted">{label}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-2 font-bold">{p.title}</p>
        </li>
      ))}
    </ul>
  );
}
