/**
 * Section opener: a thin rule, then the heading. On wide screens the heading
 * and its intro sit side by side so long sections read like a printed page.
 */
export function SectionHeading({ title, intro, id }: { title: string; intro?: string; id?: string }) {
  return (
    <div className="section-rule mb-8 grid gap-3 lg:mb-10 lg:grid-cols-12 lg:gap-8">
      <h2 id={id} className="text-2xl sm:text-3xl lg:col-span-5">
        {title}
      </h2>
      {intro && <p className="max-w-2xl leading-relaxed text-ink-muted lg:col-span-7 lg:pt-1">{intro}</p>}
    </div>
  );
}
