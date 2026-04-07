import { MessageCircle } from "lucide-react";

export default function WhatsAppButton({ waLink }) {
  return (
    <a
      href={waLink}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-20 right-4 sm:bottom-6 sm:right-20 z-[9998] group"
      data-testid="floating-whatsapp-button"
      aria-label="Chat via WhatsApp"
    >
      {/* Pulse ring */}
      <span className="absolute inset-0 rounded-full bg-[#25D366] animate-pulse-ring" />

      {/* Button */}
      <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-[#25D366] rounded-full flex items-center justify-center shadow-xl shadow-[#25D366]/30 group-hover:scale-110 transition-transform">
        <MessageCircle className="w-7 h-7 sm:w-8 sm:h-8 text-white fill-white" />
      </div>

      {/* Tooltip */}
      <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-white text-slate-800 text-sm font-semibold px-4 py-2 rounded-xl shadow-lg border border-slate-200 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none hidden sm:block">
        Chat WhatsApp
      </div>
    </a>
  );
}
