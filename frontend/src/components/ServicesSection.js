import { Card, CardContent } from "@/components/ui/card";
import { Sofa, Layers, Car, BedDouble } from "lucide-react";

const services = [
  {
    icon: Sofa,
    title: "Cuci Sofa",
    desc: "Hilangkan noda membandel, debu, dan bakteri dari sofa kesayangan Anda. Hasil bersih, wangi, dan segar.",
    price: "Mulai Rp 95.000",
    color: "#0F52BA",
    bgColor: "#0F52BA10",
  },
  {
    icon: Layers,
    title: "Cuci Karpet",
    desc: "Deep cleaning karpet dengan teknologi modern. Angkat kotoran tersembunyi dan buat karpet seperti baru.",
    price: "Rp 30.000/meter",
    color: "#0EA5E9",
    bgColor: "#0EA5E910",
  },
  {
    icon: BedDouble,
    title: "Cuci Spring Bed",
    desc: "Bersihkan kasur dari tungau, bakteri, dan noda. Tidur lebih nyenyak dengan kasur yang higienis.",
    price: "Mulai Rp 235.000",
    color: "#0F52BA",
    bgColor: "#0F52BA10",
  },
  {
    icon: Car,
    title: "Cuci Jok Mobil",
    desc: "Interior mobil bersih dan wangi. Kami bersihkan jok dari noda, debu, dan bau tidak sedap.",
    price: "Rp 80.000/jok",
    color: "#0EA5E9",
    bgColor: "#0EA5E910",
  },
];

export default function ServicesSection() {
  return (
    <section id="layanan" data-testid="services-section" className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-sm font-bold uppercase tracking-widest text-[#0F52BA] mb-3">Layanan Kami</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit']">
            Solusi Kebersihan Lengkap
          </h2>
          <p className="mt-3 text-base lg:text-lg text-slate-500 max-w-2xl mx-auto">
            Kami menyediakan berbagai layanan pembersihan profesional untuk kebutuhan rumah dan kendaraan Anda
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((s, i) => (
            <Card
              key={i}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
              data-testid={`service-card-${i}`}
            >
              <CardContent className="p-6 space-y-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"
                  style={{ backgroundColor: s.bgColor }}
                >
                  <s.icon className="w-7 h-7" style={{ color: s.color }} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#0F172A] font-['Outfit'] mb-2">{s.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-sm font-bold text-[#0F52BA]">{s.price}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Notes */}
        <div className="flex flex-wrap justify-center gap-4 mt-10">
          <div className="bg-[#0F52BA]/5 rounded-full px-5 py-2 text-sm font-medium text-[#0F52BA]">
            Sudah termasuk biaya cuci & vacum
          </div>
          <div className="bg-[#25D366]/10 rounded-full px-5 py-2 text-sm font-medium text-[#1a9e4d]">
            Order min. Rp 300.000 = Free Ongkir
          </div>
        </div>
      </div>
    </section>
  );
}
