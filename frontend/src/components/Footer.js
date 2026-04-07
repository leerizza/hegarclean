import { MapPin, Phone, Mail, Instagram } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Footer({ waLink }) {
  return (
    <footer data-testid="footer" className="bg-[#0F172A] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img
                src="https://customer-assets.emergentagent.com/job_hegar-jasa-cuci/artifacts/og5q3frh_hegarclean-logo.jpeg"
                alt="Hegar Clean Logo"
                className="w-10 h-10 rounded-xl object-cover"
              />
              <span className="font-bold text-white text-lg font-['Outfit']">Hegar Clean</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Kebersihan sebagian dari ketagihan. Jasa cuci sofa, karpet, spring bed & jok mobil profesional di Bandung.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-white font-['Outfit'] mb-4">Layanan</h4>
            <ul className="space-y-2.5">
              {["Cuci Sofa", "Cuci Karpet", "Cuci Spring Bed", "Cuci Jok Mobil"].map((item) => (
                <li key={item}>
                  <a href="#layanan" className="text-sm text-slate-400 hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links 2 */}
          <div>
            <h4 className="font-bold text-white font-['Outfit'] mb-4">Navigasi</h4>
            <ul className="space-y-2.5">
              {[
                { label: "Harga", href: "#harga" },
                { label: "Kenapa Kami", href: "#kenapa-kami" },
                { label: "Lokasi", href: "#lokasi" },
                { label: "FAQ", href: "#faq" },
              ].map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="text-sm text-slate-400 hover:text-white transition-colors">{item.label}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-bold text-white font-['Outfit'] mb-4">Kontak</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#0EA5E9] mt-0.5 shrink-0" />
                <span className="text-sm text-slate-400">Bandung & Sekitarnya, Jawa Barat</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                <a href="tel:+6281779944683" className="text-sm text-slate-400 hover:text-white transition-colors">
                  0817-7994-4683
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                <a href="mailto:hegarclean@gmail.com" className="text-sm text-slate-400 hover:text-white transition-colors">
                  hegarclean@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                <a
                  href="https://instagram.com/hegarclean.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-slate-400 hover:text-white transition-colors"
                >
                  @hegarclean.id
                </a>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8 bg-slate-800" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} Hegar Clean. All rights reserved.
          </p>
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[#25D366] font-semibold hover:underline"
            data-testid="footer-whatsapp-link"
          >
            Pesan via WhatsApp
          </a>
        </div>
      </div>
    </footer>
  );
}
