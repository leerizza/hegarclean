import { Button } from "@/components/ui/button";
import { ArrowRight, MessageCircle } from "lucide-react";

export default function FinalCTA({ waLink }) {
  return (
    <section data-testid="final-cta-section" className="py-20 lg:py-28 bg-[#0F52BA] relative overflow-hidden">
      {/* Decorative circles */}
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-5 py-2 mb-6">
          <MessageCircle className="w-4 h-4 text-white" />
          <span className="text-sm font-semibold text-white/90">Respon Cepat via WhatsApp</span>
        </div>

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight font-['Outfit'] mb-4">
          Jangan Tunggu Sampai Makin Kotor!
        </h2>
        <p className="text-base lg:text-lg text-white/70 mb-10 max-w-xl mx-auto">
          Pesan sekarang dan nikmati sofa, karpet, dan kasur yang bersih, wangi, dan bebas bakteri.
        </p>

        <Button
          asChild
          size="lg"
          className="bg-[#25D366] hover:bg-[#1fb855] text-white rounded-full px-10 h-14 text-base font-bold shadow-xl shadow-black/20 hover:scale-105 transition-all"
          data-testid="final-cta-whatsapp"
        >
          <a href={waLink} target="_blank" rel="noopener noreferrer">
            Chat WhatsApp Sekarang
            <ArrowRight className="w-5 h-5 ml-2" />
          </a>
        </Button>

        <p className="text-sm text-white/50 mt-6">Konsultasi gratis &middot; Respons dalam 5 menit</p>
      </div>
    </section>
  );
}
