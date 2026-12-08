import Link from "next/link";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export function FinalCta({ message, serviceId, title }: { message?: string; serviceId?: string; title?: string }) {
  return (
    <section className="bg-brand py-14 text-white" aria-labelledby="cta-akhir">
      <div className="container flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="cta-akhir" className="text-2xl font-bold text-white sm:text-3xl">
            {title ?? "Siap dibersihkan minggu ini?"}
          </h2>
          <p className="mt-2 text-blue-100">Kirim detail lewat WhatsApp — admin membalas dengan jadwal dan harga final.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <WhatsAppLink placement="final_cta" message={message} serviceId={serviceId} className="btn-wa">
            <WhatsAppIcon /> Pesan via WhatsApp
          </WhatsAppLink>
          <Link href="/harga#estimasi" className="btn border border-white/60 text-white hover:bg-white/10">
            Hitung estimasi
          </Link>
        </div>
      </div>
    </section>
  );
}
