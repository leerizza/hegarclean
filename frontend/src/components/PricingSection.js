import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

const pricingData = {
  sofa: {
    label: "Sofa",
    items: [
      { name: "Standard", price: "95K", unit: "/dudukan" },
      { name: "Jumbo", price: "110K", unit: "/dudukan" },
      { name: "Sofa L Standard", price: "375K", unit: "" },
      { name: "Sofa L Jumbo", price: "450K", unit: "" },
      { name: "Sofabed Standard", price: "315K", unit: "" },
      { name: "Sofabed Jumbo", price: "420K", unit: "" },
    ],
  },
  kasur: {
    label: "Kasur",
    items: [
      { name: "Kasur 200x200", price: "335K", unit: "" },
      { name: "Kasur 180x200", price: "315K", unit: "" },
      { name: "Kasur 160x200", price: "295K", unit: "" },
      { name: "Kasur 140x200", price: "275K", unit: "" },
      { name: "Kasur 120x200", price: "255K", unit: "" },
      { name: "Kasur 100x200", price: "235K", unit: "" },
      { name: "Bantal", price: "19K", unit: "" },
      { name: "Guling", price: "24K", unit: "" },
    ],
  },
  karpet: {
    label: "Karpet",
    items: [{ name: "Karpet", price: "30K", unit: "/meter" }],
  },
  jokmobil: {
    label: "Jok Mobil",
    items: [{ name: "Jok Mobil", price: "80K", unit: "/jok" }],
  },
};

function PriceRow({ name, price, unit, isLast }) {
  return (
    <div
      className={`flex items-center justify-between py-4 ${!isLast ? "border-b border-slate-100" : ""}`}
    >
      <span className="text-slate-700 font-medium">{name}</span>
      <span className="font-bold text-[#0F172A] text-lg font-['Outfit']">
        Rp {price}
        {unit && <span className="text-sm font-normal text-slate-400">{unit}</span>}
      </span>
    </div>
  );
}

export default function PricingSection({ waLink }) {
  return (
    <section id="harga" data-testid="pricing-section" className="py-20 lg:py-28 bg-[#F8FAFC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-sm font-bold uppercase tracking-widest text-[#0F52BA] mb-3">
            Daftar Harga 2026
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit']">
            Harga Transparan & Terjangkau
          </h2>
          <p className="mt-3 text-base lg:text-lg text-slate-500">
            Sudah termasuk biaya cuci & vakum. Tanpa biaya tersembunyi.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 sm:p-8">
          <Tabs defaultValue="sofa" className="w-full">
            <TabsList className="w-full h-auto flex-wrap gap-1 bg-slate-100 rounded-2xl p-1.5" data-testid="pricing-tabs-list">
              {Object.entries(pricingData).map(([key, val]) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="flex-1 rounded-xl py-2.5 text-sm font-semibold data-[state=active]:bg-[#0F52BA] data-[state=active]:text-white data-[state=active]:shadow-md"
                  data-testid={`pricing-tab-${key}`}
                >
                  {val.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {Object.entries(pricingData).map(([key, val]) => (
              <TabsContent key={key} value={key} className="mt-6" data-testid={`pricing-content-${key}`}>
                <div>
                  {val.items.map((item, i) => (
                    <PriceRow
                      key={i}
                      name={item.name}
                      price={item.price}
                      unit={item.unit}
                      isLast={i === val.items.length - 1}
                    />
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {/* Promo badges */}
          <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-slate-100">
            <Badge className="bg-[#25D366]/10 text-[#1a9e4d] border-[#25D366]/20 rounded-full px-3 py-1 text-xs font-semibold">
              Free Ongkir min. 300K
            </Badge>
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 rounded-full px-3 py-1 text-xs font-semibold">
              Diskon 15% Follow IG + Review GMaps
            </Badge>
          </div>

          {/* CTA */}
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-500 mb-4">Hubungi kami untuk harga pasti dan konsultasi gratis</p>
            <Button
              asChild
              className="bg-[#25D366] hover:bg-[#1fb855] text-white rounded-full px-8 h-12 text-sm font-bold shadow-lg shadow-[#25D366]/25 hover:scale-105 transition-all"
              data-testid="pricing-cta-whatsapp"
            >
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                Chat WhatsApp Sekarang
                <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
