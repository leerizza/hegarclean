import "@/App.css";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import SocialProof from "@/components/SocialProof";
import ServicesSection from "@/components/ServicesSection";
import BeforeAfter from "@/components/BeforeAfter";
import WhyChooseUs from "@/components/WhyChooseUs";
import PricingSection from "@/components/PricingSection";
import LocationSection from "@/components/LocationSection";
import FAQSection from "@/components/FAQSection";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";

const WA_LINK = "https://wa.me/6281779944683?text=Halo%2C%20saya%20ingin%20booking%20jasa%20cuci%20sofa%2Fkarpet";

function App() {
  return (
    <div className="min-h-screen bg-white" data-testid="app-container">
      <Navbar waLink={WA_LINK} />
      <main>
        <HeroSection waLink={WA_LINK} />
        <SocialProof />
        <ServicesSection />
        <BeforeAfter />
        <WhyChooseUs />
        <PricingSection waLink={WA_LINK} />
        <LocationSection />
        <FAQSection />
        <FinalCTA waLink={WA_LINK} />
      </main>
      <Footer waLink={WA_LINK} />
      <WhatsAppButton waLink={WA_LINK} />
    </div>
  );
}

export default App;
