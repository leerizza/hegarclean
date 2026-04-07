import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Berapa lama proses pencucian?",
    a: "Proses pencucian biasanya memakan waktu 30-60 menit tergantung ukuran dan tingkat kekotoran. Untuk sofa standar, rata-rata sekitar 30-45 menit.",
  },
  {
    q: "Apakah bisa panggilan ke rumah?",
    a: "Tentu! Kami adalah jasa cuci panggilan. Tim kami akan datang langsung ke rumah atau kantor Anda dengan peralatan lengkap. Cukup booking via WhatsApp.",
  },
  {
    q: "Apakah aman untuk anak dan hewan peliharaan?",
    a: "Sangat aman! Kami menggunakan cairan pembersih yang food-grade dan ramah lingkungan. Tidak mengandung bahan kimia berbahaya, sehingga aman untuk anak-anak dan hewan peliharaan.",
  },
  {
    q: "Berapa lama sofa/karpet kering setelah dicuci?",
    a: "Sofa dan karpet biasanya kering dalam waktu 3-5 jam tergantung pada kelembaban ruangan. Kami menggunakan teknik ekstraksi air yang membuat proses pengeringan lebih cepat.",
  },
  {
    q: "Apakah ada garansi kebersihan?",
    a: "Ya, kami memberikan garansi kepuasan. Jika Anda merasa hasilnya belum maksimal, kami akan melakukan pencucian ulang tanpa biaya tambahan.",
  },
  {
    q: "Bagaimana cara booking layanan?",
    a: "Sangat mudah! Cukup hubungi kami via WhatsApp di 0817-7994-4683, sebutkan layanan yang diinginkan, dan kami akan atur jadwal kunjungan sesuai waktu yang Anda inginkan.",
  },
];

export default function FAQSection() {
  return (
    <section id="faq" data-testid="faq-section" className="py-20 lg:py-28 bg-[#F8FAFC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <p className="text-sm font-bold uppercase tracking-widest text-[#0F52BA] mb-3">FAQ</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F172A] tracking-tight font-['Outfit']">
            Pertanyaan yang Sering Ditanyakan
          </h2>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 sm:p-8">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-b border-slate-100 last:border-0">
                <AccordionTrigger
                  className="text-left text-[#0F172A] font-semibold hover:text-[#0F52BA] hover:no-underline py-5 text-base"
                  data-testid={`faq-trigger-${i}`}
                >
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-slate-500 leading-relaxed text-sm pb-5" data-testid={`faq-content-${i}`}>
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
