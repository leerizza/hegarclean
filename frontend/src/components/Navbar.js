import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Phone } from "lucide-react";

const navLinks = [
  { href: "#layanan", label: "Layanan" },
  { href: "#harga", label: "Harga" },
  { href: "#kenapa-kami", label: "Kenapa Kami" },
  { href: "#lokasi", label: "Lokasi" },
  { href: "#faq", label: "FAQ" },
];

export default function Navbar({ waLink }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      data-testid="navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/90 backdrop-blur-xl shadow-sm border-b border-slate-200"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2" data-testid="nav-logo">
            <div className="w-10 h-10 rounded-xl bg-[#0F52BA] flex items-center justify-center">
              <span className="text-white font-bold text-lg font-['Outfit']">H</span>
            </div>
            <div className="leading-tight">
              <span className="font-bold text-[#0F52BA] text-lg font-['Outfit'] tracking-tight">Hegar Clean</span>
            </div>
          </a>

          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 hover:text-[#0F52BA] transition-colors"
                data-testid={`nav-link-${link.label.toLowerCase()}`}
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <a href="tel:+6281779944683" className="text-sm font-semibold text-[#0F52BA] flex items-center gap-1.5">
              <Phone className="w-4 h-4" />
              0817-7994-4683
            </a>
            <Button
              asChild
              className="bg-[#25D366] hover:bg-[#1fb855] text-white rounded-full px-6 font-semibold"
              data-testid="nav-cta-whatsapp"
            >
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                Pesan Sekarang
              </a>
            </Button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="lg:hidden p-2 text-slate-700"
            onClick={() => setMobileOpen(!mobileOpen)}
            data-testid="mobile-menu-toggle"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 shadow-lg" data-testid="mobile-menu">
          <div className="px-4 py-4 space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="block text-base font-medium text-slate-700 hover:text-[#0F52BA] py-2"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <Button
              asChild
              className="w-full bg-[#25D366] hover:bg-[#1fb855] text-white rounded-full font-semibold mt-2"
              data-testid="mobile-cta-whatsapp"
            >
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                Pesan via WhatsApp
              </a>
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}
