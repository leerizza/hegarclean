import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { env } from "@/config/env";
import { posts, publishedPosts } from "@/data/posts";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata() {
  return buildMetadata({
    title: "Blog Tips Perawatan Sofa, Kasur & Karpet",
    description: "Tips merawat sofa, kasur dan karpet dari tim Hegar Clean di Bandung.",
    path: "/blog",
    noindex: publishedPosts().length === 0,
  });
}

export default function BlogIndex() {
  const list = env.previewDrafts ? posts : publishedPosts();
  return (
    <>
      <Breadcrumbs items={[{ name: "Blog", path: "/blog" }]} />
      <section className="container max-w-3xl py-8 lg:py-12">
        <h1 className="text-4xl font-bold">Blog</h1>
        {list.length === 0 ? (
          <p className="card mt-8 text-ink-muted" role="status">
            Artikel sedang kami siapkan.
          </p>
        ) : (
          <ul className="mt-8 space-y-6">
            {list.map((p) => (
              <li key={p.slug} className="card">
                <p className="text-xs text-ink-muted">
                  {p.category}
                  {p.status === "draft" && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">draf</span>}
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  <Link href={`/blog/${p.slug}`} className="hover:text-brand">
                    {p.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-ink-muted">{p.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
