import { BadgeCheck, Home, Receipt, Truck, Wrench, MessageCircle } from "lucide-react";
import { liveTransportPolicy } from "@/config/rules";
import { formatRupiah } from "@/lib/money";
import { SectionHeading } from "./SectionHeading";

const items = [
  { icon: Home, title: "Dikerjakan di lokasi Anda", text: "Sofa, kasur dan karpet tidak perlu diangkut keluar rumah." },
  { icon: Wrench, title: "Mesin ekstraksi", text: "Kotoran disedot keluar dari serat, bukan hanya disikat di permukaan." },
  { icon: Receipt, title: "Harga tertulis", text: "Harga per item tercantum di website; total dikonfirmasi sebelum tim berangkat." },
  {
    icon: Truck,
    title: "Gratis transport",
    text: `Untuk order mulai ${formatRupiah(liveTransportPolicy.freeAboveSubtotal ?? 0)} di area layanan.`,
  },
  { icon: MessageCircle, title: "Pesan lewat WhatsApp", text: "Tanya, kirim foto dan atur jadwal langsung dengan admin." },
  { icon: BadgeCheck, title: "Usaha lokal Bandung", text: "Berbasis di Sariwangi, melayani Bandung Raya bagian utara dan barat." },
];

export function WhyUs() {
  return (
    <section className="section" aria-labelledby="kenapa-kami">
      <div className="container">
        <SectionHeading id="kenapa-kami" eyebrow="Kenapa Hegar Clean" title="Bersih di tempat, harga jelas di depan" />
        <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => (
            <li key={i.title} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-light">
                <i.icon className="h-5 w-5 text-brand" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold">{i.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{i.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
