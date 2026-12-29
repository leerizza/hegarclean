import { absoluteUrl } from "@/config/env";
import { verifiedAreas, areaLandingPages } from "@/config/areas";
import { liveTransportPolicy, paymentPolicy, minimumOrderRules } from "@/config/rules";
import { site } from "@/config/site";
import { publishedPosts } from "@/data/posts";
import { publicServices, startingPrice, startingPriceSuffix } from "@/lib/catalog";
import { formatRupiah } from "@/lib/money";

export const dynamic = "force-static";

/**
 * llms.txt (llmstxt.org proposal): a plain-text map of the public site for
 * AI tools that choose to read it. Google Search ignores it and it is not a
 * ranking factor; it is generated from the same config as the pages, so it
 * holds only public, verified facts and cannot drift from them.
 */
export function GET() {
  const lines: string[] = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} adalah jasa kebersihan panggilan yang berbasis di ${site.address.locality}, ${site.address.subregion}, ${site.address.region}. Tim datang ke lokasi pelanggan; tidak ada toko atau kantor untuk dikunjungi.`,
    "",
    `- Area layanan: ${verifiedAreas().map((a) => a.name).join(", ")}`,
    `- Jam operasional: ${site.openingHoursText}`,
    `- Pemesanan: lewat WhatsApp ${site.phoneDisplay} (https://wa.me/${site.whatsapp}) atau kalkulator di ${absoluteUrl("/harga#estimasi")}`,
    `- Minimal pemesanan cuci furnitur: ${formatRupiah(minimumOrderRules.furniture.amount)} per kunjungan`,
    `- Biaya transport: ${liveTransportPolicy.customerNote}`,
    `- Pembayaran: ${paymentPolicy.customerNote}`,
    `- Harga akhir dikonfirmasi admin lewat WhatsApp setelah ukuran, kondisi, dan lokasi diketahui.`,
    "",
    "## Layanan",
    "",
    ...publicServices().map((s) => {
      const low = startingPrice(s, { preview: false });
      return `- [${s.name}](${absoluteUrl(s.path)}): ${s.summary}${low !== null ? ` Mulai ${formatRupiah(low)}${startingPriceSuffix(s, { preview: false })}.` : ""}`;
    }),
    "",
    "## Harga dan pemesanan",
    "",
    `- [Daftar harga dan kalkulator](${absoluteUrl("/harga")})`,
    `- [Layanan untuk bisnis](${absoluteUrl("/corporate-cleaning")})`,
    "",
    "## Area layanan",
    "",
    `- [Semua area](${absoluteUrl("/area-layanan")})`,
    ...areaLandingPages().map((a) => `- [${a.name}](${absoluteUrl(`/area-layanan/${a.slug}`)})`),
    "",
    "## Profil dan kebijakan",
    "",
    `- [Tentang ${site.name}](${absoluteUrl("/tentang-kami")})`,
    `- [Syarat dan ketentuan](${absoluteUrl("/syarat-ketentuan")})`,
    `- [Kebijakan privasi](${absoluteUrl("/kebijakan-privasi")})`,
    `- Instagram: ${site.instagram.url}`,
  ];
  const posts = publishedPosts();
  if (posts.length) {
    lines.push("", "## Artikel", "", ...posts.map((p) => `- [${p.title}](${absoluteUrl(`/blog/${p.slug}`)}): ${p.description}`));
  }
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
}
