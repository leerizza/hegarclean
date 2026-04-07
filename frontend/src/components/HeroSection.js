import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Shield, Users, ArrowRight } from "lucide-react";

export default function HeroSection({ waLink }) {
  return (
    <section
      data-testid="hero-section"
      className="relative min-h-screen flex items-center pt-20 lg:pt-0 overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #f0f7ff 0%, #ffffff 50%, #e8f4fd 100%)"
      }}
    >
      {/* Decorative elements */}
      <div className="absolute top-20 right-0 w-[500px] h-[500px] bg-[#0F52BA]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#0EA5E9]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Content */}
          <div className="space-y-8 animate-fade-up">
            <div className="space-y-4">
              <Badge
                className="bg-[#0F52BA]/10 text-[#0F52BA] border-[#0F52BA]/20 hover:bg-[#0F52BA]/15 px-4 py-1.5 text-sm font-semibold rounded-full"
                data-testid="hero-badge"
              >
                <Star className="w-3.5 h-3.5 mr-1.5 fill-[#0F52BA]" />
                5.000+ Pelanggan Puas
              </Badge>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0F172A] tracking-tight font-['Outfit'] leading-[1.1]">
                Jasa Cuci Sofa & Karpet{" "}
                <span className="text-[#0F52BA]">Profesional</span> di Bandung
              </h1>
              <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-lg">
                Bersih, Wangi, dan Higienis Tanpa Ribet. Kami datang ke rumah Anda dengan peralatan modern dan teknisi berpengalaman.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                asChild
                size="lg"
                className="bg-[#25D366] hover:bg-[#1fb855] text-white rounded-full px-8 h-14 text-base font-bold shadow-lg shadow-[#25D366]/25 hover:scale-105 transition-all"
                data-testid="hero-cta-whatsapp"
              >
                <a href={waLink} target="_blank" rel="noopener noreferrer">
                  Pesan Sekarang via WhatsApp
                  <ArrowRight className="w-5 h-5 ml-2" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full px-8 h-14 text-base font-semibold border-slate-300 text-slate-700 hover:bg-slate-50"
                data-testid="hero-cta-pricing"
              >
                <a href="#harga">Lihat Harga</a>
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-[#0F52BA]/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-[#0F52BA]" />
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-slate-800">Anti Bakteri</p>
                  <p className="text-slate-500">Deep Cleaning</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-[#0F52BA]/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-[#0F52BA]" />
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-slate-800">5.012 Review</p>
                  <p className="text-slate-500">Google Maps</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
                ))}
              </div>
            </div>
          </div>

          {/* Right Image */}
          <div className="relative animate-fade-up" style={{ animationDelay: "0.2s" }}>
            <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-[#0F52BA]/10">
              <img
                src="https://images.unsplash.com/photo-1775178120132-f0ff7fd5cb40?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBjbGVhbmluZyUyMHNlcnZpY2V8ZW58MHx8fHwxNzc1NTc4OTAzfDA&ixlib=rb-4.1.0&q=85"
                alt="Jasa cuci sofa profesional Hegar Clean Bandung"
                className="w-full h-[400px] lg:h-[520px] object-cover"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F52BA]/20 to-transparent" />
            </div>
            {/* Floating card */}
            <div className="absolute -bottom-4 -left-4 sm:bottom-6 sm:left-6 bg-white rounded-2xl p-4 shadow-xl border border-slate-100" data-testid="hero-floating-card">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#25D366]/10 flex items-center justify-center">
                  <span className="text-2xl">&#10003;</span>
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-sm">Free Ongkir</p>
                  <p className="text-xs text-slate-500">Order min. Rp 300.000</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
