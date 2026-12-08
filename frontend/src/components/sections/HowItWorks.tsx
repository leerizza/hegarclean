import { SectionHeading } from "./SectionHeading";

const steps = [
  { title: "Pilih layanan", text: "Lihat harga per item dan hitung estimasinya sendiri di halaman Harga." },
  { title: "Kirim via WhatsApp", text: "Detail pesanan terkirim otomatis dalam format rapi. Tidak perlu mengetik ulang." },
  { title: "Konfirmasi admin", text: "Admin mengonfirmasi jadwal, ongkos transport (jika ada) dan harga final." },
  { title: "Tim datang & bekerja", text: "Tim membawa mesin dan bahan sendiri. Anda cukup menyediakan listrik dan air." },
];

export function HowItWorks() {
  return (
    <section className="section bg-slate-50" aria-labelledby="cara-pesan">
      <div className="container">
        <SectionHeading id="cara-pesan" eyebrow="Cara pesan" title="Empat langkah, tanpa ribet" />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-heading font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
