import { Home, Wrench, Timer, Wallet, UserCheck, Truck } from "lucide-react";

const features = [
  {
    icon: Home,
    title: "Datang ke Rumah",
    desc: "Kami hadir langsung ke lokasi Anda. Tidak perlu repot bawa sofa atau karpet keluar.",
  },
  {
    icon: Wrench,
    title: "Alat Modern",
    desc: "Menggunakan mesin cuci dan vakum kelas profesional untuk hasil maksimal.",
  },
  {
    icon: Timer,
    title: "Cepat Kering",
    desc: "Proses pencucian efisien, sofa dan karpet Anda cepat kering dan siap dipakai.",
  },
  {
    icon: Wallet,
    title: "Harga Terjangkau",
    desc: "Harga transparan, sudah termasuk biaya cuci dan vakum. Tanpa biaya tersembunyi.",
  },
  {
    icon: UserCheck,
    title: "Teknisi Berpengalaman",
    desc: "Tim kami terlatih dan berpengalaman menangani berbagai jenis material furnitur.",
  },
  {
    icon: Truck,
    title: "Free Ongkir",
    desc: "Gratis ongkos kirim untuk order minimal Rp 300.000. Hemat tanpa batas!",
  },
];

export default function WhyChooseUs() {
  return (
    <section id="kenapa-kami" data-testid="why-choose-us-section" className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left: Image */}
          <div className="relative">
            <div className="rounded-3xl overflow-hidden shadow-xl">
              <img
                src="https://static.prod-images.emergentagent.com/jobs/291aa238-f336-49f0-9233-9f81c59bb3e9/images/3ae6e05539d9aac24494faf1381b62b487558aa76329e00ca7d5a629cef7d9b2.png"
                alt="Ruang tamu bersih setelah layanan Hegar Clean"
                className="w-full h-[350px] lg:h-[450px] object-cover"
                loading="lazy"
              />
            </div>
            {/* Promo badge */}
            <div className="absolute -bottom-4 -right-4 sm:bottom-6 sm:right-6 bg-[#0F52BA] text-white rounded-2xl p-5 shadow-xl" data-testid="promo-badge">
              <p className="text-3xl font-extrabold font-['Outfit']">15%</p>
              <p className="text-xs font-medium opacity-90">Diskon Follow IG &</p>
              <p className="text-xs font-medium opacity-90">Review di GMaps</p>
            </div>
          </div>

          {/* Right: Features */}
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-[#0F52BA] mb-3">Kenapa Hegar Clean?</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit'] mb-8">
              Bersih Maksimal, Harga Minimal
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {features.map((f, i) => (
                <div key={i} className="flex gap-4" data-testid={`feature-${i}`}>
                  <div className="w-12 h-12 shrink-0 rounded-xl bg-[#0F52BA]/10 flex items-center justify-center">
                    <f.icon className="w-6 h-6 text-[#0F52BA]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F172A] text-sm mb-1">{f.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
