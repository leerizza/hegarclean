import { MapPin, Clock, Phone } from "lucide-react";

export default function LocationSection() {
  return (
    <section id="lokasi" data-testid="location-section" className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-sm font-bold uppercase tracking-widest text-[#0F52BA] mb-3">Lokasi Kami</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit']">
            Area Layanan Bandung & Sekitarnya
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Map */}
          <div className="lg:col-span-3 rounded-3xl overflow-hidden shadow-lg border border-slate-200 h-[350px] lg:h-[400px]">
            <iframe
              title="Lokasi Hegar Clean Bandung"
              src="https://maps.google.com/maps?q=Hegar+Clean+Bandung+Sariwangi&t=&z=14&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              data-testid="google-maps-embed"
            />
          </div>

          {/* Info Cards */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#F8FAFC] rounded-2xl p-6 border border-slate-100">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-[#0F52BA]/10 flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-[#0F52BA]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] mb-1 font-['Outfit']">Alamat</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    The Sariwangi Village, Jl. Mekarwangi Desa No.23 Blok 4, RT.02/RW.12, Sariwangi, Kec. Parongpong, Kabupaten Bandung Barat, Jawa Barat 40559
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#F8FAFC] rounded-2xl p-6 border border-slate-100">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-[#0F52BA]/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-[#0F52BA]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] mb-1 font-['Outfit']">Jam Operasional</h3>
                  <p className="text-sm text-slate-500">Buka jam 08.00</p>
                  <p className="text-xs text-slate-400 mt-1">Tutup di beberapa hari tertentu</p>
                </div>
              </div>
            </div>

            <div className="bg-[#F8FAFC] rounded-2xl p-6 border border-slate-100">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-[#0F52BA]/10 flex items-center justify-center">
                  <Phone className="w-6 h-6 text-[#0F52BA]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] mb-1 font-['Outfit']">Kontak</h3>
                  <a href="tel:+6281779944683" className="text-sm text-[#0F52BA] font-semibold hover:underline block">
                    0817-7994-4683
                  </a>
                  <a href="mailto:hegarclean@gmail.com" className="text-sm text-slate-500 hover:underline block mt-1">
                    hegarclean@gmail.com
                  </a>
                </div>
              </div>
            </div>

            {/* Coverage Areas */}
            <div className="bg-[#0F52BA]/5 rounded-2xl p-6">
              <h3 className="font-bold text-[#0F172A] mb-3 font-['Outfit'] text-sm">Area Layanan:</h3>
              <div className="flex flex-wrap gap-2">
                {["Bandung", "Cimahi", "Lembang", "Padalarang", "Bandung Barat", "Parongpong"].map((area) => (
                  <span key={area} className="bg-white text-[#0F52BA] text-xs font-medium px-3 py-1.5 rounded-full border border-[#0F52BA]/20">
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
