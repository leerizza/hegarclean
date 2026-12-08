import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FinalCta } from "@/components/sections/FinalCta";
import { JsonLd } from "@/components/site/JsonLd";
import { absoluteUrl, env } from "@/config/env";
import { site } from "@/config/site";
import { posts } from "@/data/posts";
import { getServiceById } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

const visible = () => posts.filter((p) => p.status === "published" || env.previewDrafts);

export function generateStaticParams() {
  return visible().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = visible().find((p) => p.slug === slug);
  if (!post) return {};
  return buildMetadata({ title: post.title, description: post.description, path: `/blog/${post.slug}`, type: "article", noindex: post.status !== "published" });
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = visible().find((p) => p.slug === slug);
  if (!post) notFound();
  const related = post.relatedServiceIds.map(getServiceById).filter((s) => s !== undefined);
  return (
    <>
      {post.status === "draft" && (
        <p className="bg-amber-100 py-2 text-center text-sm font-semibold text-amber-900">Pratinjau draf — belum dipublikasikan.</p>
      )}
      <Breadcrumbs
        items={[
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
      />
      <article className="container prose-hc max-w-3xl py-8 lg:py-12">
        <h1 className="mb-3 text-4xl font-bold leading-tight">{post.title}</h1>
        <p className="text-sm">
          {post.author} · <time dateTime={post.updatedAt}>{new Date(`${post.updatedAt}T00:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</time>
        </p>
        {post.body.map((b, i) =>
          b.type === "p" ? (
            <p key={i}>{b.text}</p>
          ) : b.type === "h2" ? (
            <h2 key={i}>{b.text}</h2>
          ) : (
            <ul key={i}>
              {b.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          ),
        )}
        {related.length > 0 && (
          <aside className="card mt-10 !text-ink">
            <p className="font-semibold">Layanan terkait</p>
            <ul className="!mb-0 !list-none !pl-0">
              {related.map((s) => (
                <li key={s.id}>
                  <Link href={s.path} className="text-brand hover:underline">
                    {s.name} →
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </article>
      <FinalCta />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.description,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          author: { "@type": "Organization", name: post.author },
          publisher: { "@type": "Organization", name: site.name, logo: { "@type": "ImageObject", url: absoluteUrl("/images/logo-192.webp") } },
          mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
          inLanguage: "id-ID",
        }}
      />
    </>
  );
}
