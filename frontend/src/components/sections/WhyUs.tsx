import { SectionHeading } from "./SectionHeading";

/** Facts a customer should know before booking. No icons, no superlatives. */
const items = [
  {
    title: "Dikerjakan di tempat",
    text: "Sofa, kasur, dan karpet tidak diangkut ke mana-mana. Tim membawa mesin, vakum, dan bahan pembersih.",
  },
  {
    title: "Memakai mesin ekstraksi",
    text: "Cairan pembersih disemprotkan ke serat, lalu kotoran dan airnya langsung disedot kembali.",
  },
  {
    title: "Total dipastikan sebelum berangkat",
    text: "Harga per item tercantum di website. Admin memastikan totalnya sebelum tim berangkat.",
  },
  {
    title: "Noda lama belum tentu hilang",
    text: "Noda permanen atau warna yang sudah luntur mungkin hanya memudar. Tim memberi tahu kondisinya sebelum mulai.",
  },
  {
    title: "Berangkat dari Sariwangi",
    text: "Basecamp kami ada di Parongpong, Bandung Barat. Bandung utara, Cimahi, dan Lembang paling mudah dijangkau.",
  },
];

export function WhyUs() {
  return (
    <section className="section bg-paper" aria-labelledby="sebelum-pesan">
      <div className="container">
        <SectionHeading id="sebelum-pesan" title="Yang perlu diketahui sebelum memesan" />
        <dl className="grid border-b border-line md:grid-cols-2 md:gap-x-12">
          {items.map((i) => (
            <div key={i.title} className="border-t border-line py-5">
              <dt className="font-extrabold">{i.title}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-ink-muted">{i.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
