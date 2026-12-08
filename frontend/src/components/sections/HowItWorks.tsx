import { SectionHeading } from "./SectionHeading";

const steps = [
  { title: "Pilih layanan", text: "Lihat harga per item dan hitung perkiraan biayanya di halaman Harga." },
  { title: "Kirim lewat WhatsApp", text: "Rincian pesanan langsung tersusun di pesan WhatsApp, jadi tidak perlu mengetik ulang." },
  { title: "Admin mengonfirmasi", text: "Admin memastikan jadwal, biaya transport (kalau ada), dan harga akhir." },
  { title: "Tim datang", text: "Tim membawa mesin dan bahan sendiri. Anda cukup menyediakan listrik dan air." },
];

export function HowItWorks() {
  return (
    <section className="section" aria-labelledby="cara-pesan">
      <div className="container">
        <SectionHeading id="cara-pesan" title="Cara memesan" />
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title}>
              <p className="num text-4xl font-extrabold text-brand" aria-hidden="true">
                {i + 1}
              </p>
              <h3 className="mt-2 text-lg">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
