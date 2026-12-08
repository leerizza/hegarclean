import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { QuotationForm } from "@/components/sections/QuotationForm";
import { publicServices } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Minta Penawaran Cleaning untuk Bisnis",
  description: "Formulir permintaan penawaran cuci kasur, sofa, karpet dan kursi dalam jumlah banyak untuk hotel, kos, villa dan kantor di Bandung.",
  path: "/request-quotation",
});

export default function RequestQuotationPage() {
  const options = [...publicServices().map((s) => s.name), "Cuci kursi kantor atau restoran", "Lainnya (jelaskan di catatan)"];
  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Untuk Bisnis", path: "/corporate-cleaning" },
          { name: "Minta Penawaran", path: "/request-quotation" },
        ]}
      />
      <section className="container max-w-3xl py-8 lg:py-12">
        <h1 className="text-4xl">Minta Penawaran</h1>
        <p className="mb-8 mt-3 text-lg text-ink-muted">
          Ceritakan kebutuhan properti Anda. Kami akan membalas lewat WhatsApp untuk menanyakan rincian atau langsung mengirim penawaran tertulis.
        </p>
        <QuotationForm serviceOptions={options} />
      </section>
    </>
  );
}
