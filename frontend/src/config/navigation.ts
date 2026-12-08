import { publishedPosts } from "@/data/posts";
import { visibleBundles, visibleSubscriptions } from "@/lib/catalog";
import type { NavItem } from "@/components/site/Header";

export function mainNav(): NavItem[] {
  return [
    { href: "/jasa-cleaning", label: "Layanan" },
    { href: "/harga", label: "Harga" },
    ...(visibleBundles().length ? [{ href: "/paket-cleaning", label: "Paket" }] : []),
    ...(visibleSubscriptions().length ? [{ href: "/langganan", label: "Langganan" }] : []),
    { href: "/corporate-cleaning", label: "Untuk Bisnis" },
    { href: "/area-layanan", label: "Area Layanan" },
    ...(publishedPosts().length ? [{ href: "/blog", label: "Blog" }] : []),
    { href: "/#faq", label: "FAQ" },
  ];
}
