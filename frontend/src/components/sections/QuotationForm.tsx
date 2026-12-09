"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { getAttribution, trackEvent } from "@/lib/analytics";
import { buildWhatsAppUrl, normalizeWhatsAppNumber, templates, WHATSAPP_INVALID_MESSAGE } from "@/lib/whatsapp";
import { BUSINESS_CATEGORIES, FREQUENCIES } from "@/server/validation-options";

type Status = { kind: "idle" } | { kind: "submitting" } | { kind: "success"; reference: string } | { kind: "error"; messages: string[] };

const empty = {
  companyName: "",
  picName: "",
  phone: "",
  email: "",
  businessCategory: "",
  propertyLocation: "",
  estimatedQuantity: "",
  frequency: "",
  preferredSchedule: "",
  notes: "",
  website: "",
};

export function QuotationForm({ serviceOptions }: { serviceOptions: string[] }) {
  const [form, setForm] = useState(empty);
  const [services, setServices] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const fieldErrors: Partial<Record<string, string>> = {};
  if (!form.companyName.trim()) fieldErrors.companyName = "Nama perusahaan wajib diisi";
  if (!form.picName.trim()) fieldErrors.picName = "Nama kontak wajib diisi";
  if (!normalizeWhatsAppNumber(form.phone)) fieldErrors.phone = WHATSAPP_INVALID_MESSAGE;
  if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) fieldErrors.email = "Format email tidak valid";
  if (!form.businessCategory) fieldErrors.businessCategory = "Pilih jenis usaha";
  if (!form.propertyLocation.trim()) fieldErrors.propertyLocation = "Lokasi properti wajib diisi";
  if (services.length === 0) fieldErrors.services = "Pilih minimal satu layanan";
  const errorList = Object.values(fieldErrors) as string[];

  const whatsappMessage = (reference?: string) =>
    templates.corporate({
      company: form.companyName,
      businessType: form.businessCategory,
      services: services.join(", "),
      quantity: form.estimatedQuantity,
    }) + (reference ? `\nNomor permintaan: ${reference}` : "");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errorList.length > 0) return;
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, requestedServices: services, attribution: getAttribution() }),
      });
      const data = (await res.json().catch(() => ({}))) as { reference?: string; errors?: string[]; error?: string };
      if (res.ok && data.reference) {
        trackEvent("request_quotation", { booking_reference: data.reference, item_category: form.businessCategory });
        trackEvent("generate_lead", { item_category: form.businessCategory });
        setStatus({ kind: "success", reference: data.reference });
        return;
      }
      if (res.status === 422 && data.errors?.length) {
        setStatus({ kind: "error", messages: data.errors });
        return;
      }
      setStatus({
        kind: "error",
        messages: [
          res.status === 429
            ? "Permintaan belum tercatat: terlalu banyak permintaan dari perangkat ini dalam waktu singkat. Kirim lewat WhatsApp supaya tim kami tetap menerimanya."
            : "Permintaan belum tercatat karena sistem kami sedang bermasalah. Kirim lewat WhatsApp supaya tim kami tetap menerimanya.",
        ],
      });
    } catch {
      setStatus({ kind: "error", messages: ["Permintaan belum tercatat karena koneksi bermasalah. Coba lagi, atau kirim lewat WhatsApp."] });
    }
  }

  if (status.kind === "success") {
    return (
      <div className="card space-y-4" role="status">
        <CheckCircle2 className="h-10 w-10 text-wa-dark" aria-hidden="true" />
        <h2 className="text-2xl font-bold">Permintaan penawaran terkirim</h2>
        <p className="text-ink-muted">
          Nomor permintaan: <strong className="num text-ink">{status.reference}</strong>. Tim kami akan menghubungi {form.picName} lewat WhatsApp untuk survei atau mengirim penawaran tertulis.
        </p>
        <a
          href={buildWhatsAppUrl(whatsappMessage(status.reference))}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-wa"
          onClick={() => trackEvent("whatsapp_click", { placement: "quotation_success" })}
        >
          <WhatsAppIcon /> Lanjutkan di WhatsApp
        </a>
      </div>
    );
  }

  const invalid = (key: string) => touched && !!fieldErrors[key];
  const errorText = (key: string) =>
    invalid(key) ? (
      <span id={`${key}-error`} className="mt-1 block text-xs text-red-700">
        {fieldErrors[key]}
      </span>
    ) : null;
  const aria = (key: string) => ({ "aria-invalid": invalid(key), "aria-describedby": invalid(key) ? `${key}-error` : undefined });

  return (
    <form className="card space-y-5" onSubmit={onSubmit} noValidate>
      {touched && errorList.length > 0 && (
        <div className="rounded bg-red-50 p-3 text-sm text-red-700" role="alert">
          Periksa lagi: {errorList.join(", ").toLowerCase()}.
        </div>
      )}
      {status.kind === "error" && (
        <div className="rounded bg-red-50 p-3 text-sm text-red-700" role="alert">
          <ul className="space-y-1">
            {status.messages.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <a href={buildWhatsAppUrl(whatsappMessage())} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold underline">
            Kirim lewat WhatsApp
          </a>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Nama perusahaan / properti <span aria-hidden="true">*</span>
          <input className="input mt-1" value={form.companyName} onChange={set("companyName")} autoComplete="organization" required {...aria("companyName")} />
          {errorText("companyName")}
        </label>
        <label className="text-sm font-medium">
          Nama kontak (PIC) <span aria-hidden="true">*</span>
          <input className="input mt-1" value={form.picName} onChange={set("picName")} autoComplete="name" required {...aria("picName")} />
          {errorText("picName")}
        </label>
        <label className="text-sm font-medium">
          No. WhatsApp <span aria-hidden="true">*</span>
          <input type="tel" inputMode="tel" className="input mt-1" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="08xx-xxxx-xxxx" required {...aria("phone")} />
          {errorText("phone")}
        </label>
        <label className="text-sm font-medium">
          Email
          <input type="email" className="input mt-1" value={form.email} onChange={set("email")} autoComplete="email" {...aria("email")} />
          {errorText("email")}
        </label>
        <label className="text-sm font-medium">
          Jenis usaha <span aria-hidden="true">*</span>
          <select className="input mt-1" value={form.businessCategory} onChange={set("businessCategory")} required {...aria("businessCategory")}>
            <option value="">Pilih</option>
            {BUSINESS_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {errorText("businessCategory")}
        </label>
        <label className="text-sm font-medium">
          Lokasi properti <span aria-hidden="true">*</span>
          <input className="input mt-1" value={form.propertyLocation} onChange={set("propertyLocation")} placeholder="Misalnya Setiabudi, Bandung" required {...aria("propertyLocation")} />
          {errorText("propertyLocation")}
        </label>
      </div>

      <fieldset {...aria("services")}>
        <legend className="text-sm font-medium">
          Layanan yang dibutuhkan <span aria-hidden="true">*</span>
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {serviceOptions.map((opt) => (
            <label key={opt} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand"
                checked={services.includes(opt)}
                onChange={(e) => setServices((prev) => (e.target.checked ? [...prev, opt] : prev.filter((x) => x !== opt)))}
              />
              {opt}
            </label>
          ))}
        </div>
        {errorText("services")}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Perkiraan jumlah
          <input className="input mt-1" value={form.estimatedQuantity} onChange={set("estimatedQuantity")} placeholder="Misalnya 20 kasur, 10 sofa 3 dudukan" />
        </label>
        <label className="text-sm font-medium">
          Frekuensi
          <select className="input mt-1" value={form.frequency} onChange={set("frequency")}>
            <option value="">Pilih</option>
            {FREQUENCIES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Jadwal yang diinginkan
          <input className="input mt-1" value={form.preferredSchedule} onChange={set("preferredSchedule")} placeholder="Misalnya minggu kedua Januari, saat tamu sepi" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Catatan
          <textarea className="input mt-1 min-h-28" value={form.notes} onChange={set("notes")} maxLength={2000} />
        </label>
      </div>

      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
        </label>
      </div>

      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={status.kind === "submitting"}>
        {status.kind === "submitting" ? "Mengirim…" : "Kirim permintaan penawaran"}
      </button>
      <p className="text-xs text-ink-muted">
        Data disimpan untuk menindaklanjuti permintaan ini, sesuai kebijakan privasi. Kami tidak mengirim promosi tanpa persetujuan Anda.
      </p>
    </form>
  );
}
