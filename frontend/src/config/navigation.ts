import { visibleBundles, visibleSubscriptions } from "@/lib/catalog";
import type { NavItem } from "@/components/site/Header";

export function mainNav(): NavItem[] {
  return [
    { href: "/jasa-cleaning", label: "Layanan" },
    { href: "/harga", label: "Harga" },
    ...(visibleBundles().length ? [{ href: "/paket-cleaning", label: "Paket" }] : []),
    ...(visibleSubscriptions().length ? [{ href: "/langganan", label: "Langganan" }] : []),
    { href: "/area-layanan", label: "Area Layanan" },
    { href: "/#faq", label: "FAQ" },
  ];
}
