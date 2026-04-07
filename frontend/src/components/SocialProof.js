import { Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const testimonials = [
  {
    name: "Siti Rahayu",
    location: "Bandung Utara",
    rating: 5,
    text: "Sofa saya sudah sangat kotor, setelah dicuci Hegar Clean jadi kayak baru lagi! Wanginya tahan lama. Sangat recommended!",
    service: "Cuci Sofa",
  },
  {
    name: "Budi Santoso",
    location: "Cimahi",
    rating: 5,
    text: "Cepat, bersih, dan harganya terjangkau. Teknisinya ramah dan profesional. Pasti order lagi!",
    service: "Cuci Karpet",
  },
  {
    name: "Dewi Anggraeni",
    location: "Lembang",
    rating: 5,
    text: "Kasur anak saya banyak noda, setelah dicuci bersih banget dan anti bakteri. Aman untuk anak-anak.",
    service: "Cuci Kasur",
  },
  {
    name: "Ahmad Fauzi",
    location: "Padalarang",
    rating: 5,
    text: "Jok mobil saya sudah lama nggak dicuci, hasilnya luar biasa bersih. Proses cepat dan nggak ribet.",
    service: "Cuci Jok Mobil",
  },
];

export default function SocialProof() {
  return (
    <section data-testid="social-proof-section" className="py-20 lg:py-28 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-5 py-2 mb-6">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="text-sm font-bold">5.012 Review di Google</span>
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit']">
            Dipercaya Ribuan Pelanggan
          </h2>
          <p className="mt-3 text-base lg:text-lg text-slate-500 max-w-2xl mx-auto">
            Lihat apa kata pelanggan kami yang sudah merasakan layanan Hegar Clean
          </p>
        </div>

        {/* Testimonial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.map((t, i) => (
            <Card
              key={i}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300"
              data-testid={`testimonial-card-${i}`}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(t.rating)].map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">"{t.text}"</p>
                <div className="border-t border-slate-100 pt-4">
                  <p className="font-semibold text-sm text-slate-800">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.location} &middot; {t.service}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
