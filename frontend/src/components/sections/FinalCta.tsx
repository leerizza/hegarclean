import Link from "next/link";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export function FinalCta({ message, serviceId, title }: { message?: string; serviceId?: string; title?: string }) {
  return (
    <section className="bg-brand-dark py-12 text-white lg:py-14" aria-labelledby="cta-akhir">
      <div className="container grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <h2 id="cta-akhir" className="text-2xl text-white sm:text-3xl">
            {title ?? "Cek jadwal dan harga lewat WhatsApp"}
          </h2>
          <p className="mt-2 max-w-xl text-white/80">
            Kirim jenis barang, ukuran, dan alamat. Admin akan membalas dengan jadwal yang tersedia dan harga akhirnya.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
          <WhatsAppLink placement="final_cta" message={message} serviceId={serviceId} className="btn-wa">
            <WhatsAppIcon /> Pesan lewat WhatsApp
          </WhatsAppLink>
          <Link href="/harga#estimasi" className="btn border border-white/50 text-white hover:border-white">
            Hitung perkiraan biaya
          </Link>
        </div>
      </div>
    </section>
  );
}
