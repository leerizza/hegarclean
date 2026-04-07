import { Sparkles, ShieldCheck } from "lucide-react";

export default function BeforeAfter() {
  return (
    <section data-testid="before-after-section" className="py-20 lg:py-28 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-sm font-bold uppercase tracking-widest text-[#0F52BA] mb-3">Hasil Nyata</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit']">
            Sebelum & Sesudah
          </h2>
          <p className="mt-3 text-base lg:text-lg text-slate-500 max-w-2xl mx-auto">
            Lihat transformasi luar biasa dari layanan deep cleaning kami
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-[#0F52BA]/10">
            <img
              src="https://static.prod-images.emergentagent.com/jobs/291aa238-f336-49f0-9233-9f81c59bb3e9/images/b38a6855737fa044ee9be28ae61f605a647f0feb7607d8c4731268fc6f8903d6.png"
              alt="Sebelum dan sesudah cuci sofa - Hegar Clean"
              className="w-full h-[300px] sm:h-[400px] lg:h-[480px] object-cover"
              loading="lazy"
              data-testid="before-after-image"
            />
            {/* Labels */}
            <div className="absolute top-6 left-6 bg-red-500/90 text-white px-4 py-2 rounded-full text-sm font-bold backdrop-blur-sm">
              Sebelum
            </div>
            <div className="absolute top-6 right-6 bg-[#25D366]/90 text-white px-4 py-2 rounded-full text-sm font-bold backdrop-blur-sm">
              Sesudah
            </div>
          </div>

          {/* Feature badges */}
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            <div className="flex items-center gap-2 bg-white rounded-full px-5 py-3 shadow-sm border border-slate-100">
              <Sparkles className="w-5 h-5 text-[#0F52BA]" />
              <span className="text-sm font-semibold text-slate-700">Deep Cleaning</span>
            </div>
            <div className="flex items-center gap-2 bg-white rounded-full px-5 py-3 shadow-sm border border-slate-100">
              <ShieldCheck className="w-5 h-5 text-[#0F52BA]" />
              <span className="text-sm font-semibold text-slate-700">Anti Bakteri</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
