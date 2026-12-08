"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { comboDiscountRule, minimumOrderRules, type TransportPolicy } from "@/config/rules";
import { getAttribution, trackEvent, trackOnce } from "@/lib/analytics";
import { formatRupiah } from "@/lib/money";
import { calculateQuote, type OrderLineInput } from "@/lib/pricing/quote";
import type { PriceItem, Service } from "@/lib/types";
import { buildWhatsAppUrl, generateBookingReference, normalizePhone, templates } from "@/lib/whatsapp";

interface Props {
  /** Visible services with only their visible price items (already filtered server-side). */
  services: Service[];
  transportPolicy: TransportPolicy;
  areas: string[];
  allowProposedPrices: boolean;
  initialServiceId?: string;
}

const MIN_ORDER_ERROR = "Minimal pemesanan belum terpenuhi";

function stepFor(item: PriceItem): number {
  return item.qtyDecimals ? 0.5 : 1;
}

export function EstimateCalculator({ services, transportPolicy, areas, allowProposedPrices, initialServiceId }: Props) {
  const firstService = services.find((s) => s.id === initialServiceId) ?? services[0];
  const [serviceId, setServiceId] = useState(firstService?.id ?? "");
  const [priceItemId, setPriceItemId] = useState(firstService?.prices[0]?.id ?? "");
  const [lines, setLines] = useState<OrderLineInput[]>([]);
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const phoneInvalid = phone.trim() !== "" && normalizePhone(phone) === null;

  const selectedService = services.find((s) => s.id === serviceId);
  const itemOf = (l: OrderLineInput) => services.find((s) => s.id === l.serviceId)?.prices.find((p) => p.id === l.priceItemId);

  const quote = useMemo(
    () =>
      calculateQuote(
        { lines },
        {
          services,
          transportPolicy,
          surchargeRules: [],
          allowProposedPrices,
          minimumGeneralCleaningHours: 2,
          comboDiscount: comboDiscountRule,
        },
      ),
    [lines, services, transportPolicy, allowProposedPrices],
  );

  // First time the selection forms a valid quote (minimum order met, no blocking errors).
  const quoteComplete = lines.length > 0 && quote.valid;
  useEffect(() => {
    if (quoteComplete) {
      trackOnce("price_calculator_complete", "price_calculator_complete", { value: quote.estimatedTotal, currency: "IDR", items_count: lines.length });
    }
    // Only the transition to a valid quote matters; later edits must not re-fire it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteComplete]);

  const combo = quote.combo;
  const comboNames = comboDiscountRule.eligibleServiceIds
    .map((id) => services.find((s) => s.id === id)?.name.replace(/^Cuci /, "").toLowerCase())
    .filter(Boolean)
    .join(", ");

  const blockingErrors = lines.length === 0 ? [] : quote.errors.filter((e) => e !== MIN_ORDER_ERROR);
  const progress = quote.minimumOrder.required > 0 ? Math.min(100, (quote.minimumOrder.subtotal / quote.minimumOrder.required) * 100) : 0;

  // Suggestions: items from the chosen services and their related services, closest to the shortfall.
  const minimumOrder = quote.minimumOrder;
  const suggestions = useMemo(() => {
    if (minimumOrder.satisfied || lines.length === 0) return [];
    const ids = new Set<string>();
    for (const l of lines) {
      ids.add(l.serviceId);
      services.find((s) => s.id === l.serviceId)?.related.forEach((r) => ids.add(r));
    }
    const candidates: { service: Service; item: PriceItem }[] = [];
    for (const s of services) {
      if (!ids.has(s.id)) continue;
      for (const item of s.prices) {
        if (item.addOnOf || item.tiers || item.model === "quote") continue;
        if (lines.some((l) => l.priceItemId === item.id)) continue;
        candidates.push({ service: s, item });
      }
    }
    const gap = minimumOrder.shortfall;
    return candidates
      .sort((a, b) => Math.abs(a.item.amount - gap) - Math.abs(b.item.amount - gap) || a.item.amount - b.item.amount)
      .slice(0, 3);
  }, [minimumOrder, lines, services]);

  function addLine(sId: string, pId: string, qty?: number) {
    const item = services.find((s) => s.id === sId)?.prices.find((p) => p.id === pId);
    if (!item) return;
    const startQty = qty ?? Math.max(item.minQty ?? 1, item.tiers?.[0]?.minQty ?? 1);
    setLines((prev) => {
      const existing = prev.find((l) => l.serviceId === sId && l.priceItemId === pId);
      if (existing) {
        return prev.map((l) => (l === existing ? { ...l, quantity: l.quantity + stepFor(item) } : l));
      }
      return [...prev, { serviceId: sId, priceItemId: pId, quantity: startQty }];
    });
    trackEvent("add_to_cart", { item_id: pId, item_name: item.label, service_id: sId, value: item.amount, currency: "IDR" });
    trackOnce("booking_start", "booking_start", { service_id: sId, placement: "estimate_calculator" });
  }

  function updateQty(index: number, quantity: number) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, quantity } : l)));
  }

  function removeLine(index: number) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  async function submit() {
    if (!quote.valid || phoneInvalid || submitting) return;
    setServerErrors([]);
    setSubmitting(true);
    // Open the tab synchronously inside the click so mobile browsers do not block it,
    // then point it at WhatsApp once the server has issued the booking reference.
    const popup = window.open("", "_blank");

    let reference = generateBookingReference();
    let estimate = quote.estimatedTotal;
    let stored = false;
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lines,
          customer: { name, phone, area, address },
          schedule: { date, time },
          attribution: getAttribution(),
          website,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reference?: string; estimatedTotal?: number; errors?: string[] };
      if (res.status === 422 && data.errors?.length) {
        popup?.close();
        setServerErrors(data.errors);
        setSubmitting(false);
        return;
      }
      if (res.ok && data.reference) {
        reference = data.reference;
        estimate = data.estimatedTotal ?? estimate;
        stored = true;
      }
    } catch {
      // Network/server problem: never block the customer — continue to WhatsApp with a local reference.
    }

    const transportNote =
      quote.transport.status === "free"
        ? "Biaya transport: gratis"
        : quote.transport.status === "unverified"
          ? "Biaya transport: dikonfirmasi admin"
          : `Biaya transport: ${quote.transport.reason.toLowerCase()}`;
    const startingAtNote = lines.some((l) => itemOf(l)?.model === "starting_at")
      ? "Sebagian harga masih harga mulai. Harga akhirnya menyesuaikan luas, kondisi, dan jumlah petugas."
      : null;
    const comboNote = quote.combo?.applied ? `${quote.combo.applied.label}: -${formatRupiah(quote.combo.applied.amount)}` : null;
    const message = templates.booking({
      name: name.trim(),
      address: [address.trim(), area].filter(Boolean).join(", "),
      lines: quote.lines.map((l) => ({ label: `${l.serviceName}: ${l.label}`, quantity: l.quantity, unit: l.unit })),
      date,
      time,
      estimate,
      reference,
      note: [comboNote, transportNote, startingAtNote].filter(Boolean).join("\n"),
    });
    trackEvent("booking_submit", {
      booking_reference: reference,
      value: estimate,
      currency: "IDR",
      items_count: quote.lines.length,
      placement: stored ? "stored" : "whatsapp_only",
    });
    trackEvent("whatsapp_click", { placement: "estimate_calculator" });

    const url = buildWhatsAppUrl(message);
    if (popup) {
      popup.opener = null;
      popup.location.href = url;
    } else {
      window.location.href = url;
    }
    setSubmitting(false);
  }

  if (services.length === 0) {
    return <p className="card text-ink-muted">Kalkulator belum tersedia. Silakan hubungi kami lewat WhatsApp.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Picker + lines */}
      <div className="card space-y-5 lg:col-span-3">
        <fieldset className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end">
          <legend className="mb-2 text-lg font-extrabold">1. Pilih layanan</legend>
          <label className="text-sm font-medium">
            Layanan
            <select
              className="input mt-1"
              value={serviceId}
              onChange={(e) => {
                const s = services.find((x) => x.id === e.target.value);
                setServiceId(e.target.value);
                setPriceItemId(s?.prices[0]?.id ?? "");
                if (s) trackEvent("select_service", { service_id: s.id, service_name: s.name });
              }}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Jenis/ukuran
            <select className="input mt-1" value={priceItemId} onChange={(e) => setPriceItemId(e.target.value)}>
              {selectedService?.prices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} · {p.model === "starting_at" ? "mulai " : ""}
                  {formatRupiah(p.amount)}
                  {p.unit ? `/${p.unit}` : ""}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn-primary" onClick={() => addLine(serviceId, priceItemId)} disabled={!priceItemId}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Tambah
          </button>
        </fieldset>

        {lines.length === 0 ? (
          <p className="rounded border border-dashed border-line-strong p-6 text-center text-sm text-ink-muted">
            Belum ada layanan yang dipilih. Tambahkan satu atau beberapa layanan untuk satu kunjungan.
          </p>
        ) : (
          <ul className="divide-y divide-line" aria-label="Layanan yang dipilih">
            {lines.map((l, i) => {
              const item = itemOf(l);
              const service = services.find((s) => s.id === l.serviceId);
              if (!item || !service) return null;
              const step = stepFor(item);
              const qLine = quote.lines.find((x) => x.priceItemId === l.priceItemId);
              return (
                <li
                  key={`${l.serviceId}-${l.priceItemId}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto_7rem_auto]"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{item.label}</p>
                    <p className="text-xs text-ink-muted">
                      {service.name} · {formatRupiah(qLine?.unitPrice ?? item.amount)}
                      {item.unit ? `/${item.unit}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="flex h-11 w-11 items-center justify-center justify-self-end rounded sm:order-last text-ink-muted hover:text-red-600"
                    aria-label={`Hapus ${item.label}`}
                    onClick={() => removeLine(i)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="flex h-11 w-11 items-center justify-center rounded border border-line-strong"
                      aria-label={`Kurangi ${item.label}`}
                      onClick={() => updateQty(i, Math.max(step, +(l.quantity - step).toFixed(1)))}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <label className="sr-only" htmlFor={`qty-${i}`}>
                      Jumlah {item.label}
                    </label>
                    <input
                      id={`qty-${i}`}
                      type="number"
                      inputMode="decimal"
                      min={step}
                      step={step}
                      value={l.quantity}
                      onChange={(e) => updateQty(i, Number(e.target.value))}
                      className="input h-11 w-16 py-0 text-center"
                    />
                    <button
                      type="button"
                      className="flex h-11 w-11 items-center justify-center rounded border border-line-strong"
                      aria-label={`Tambah ${item.label}`}
                      onClick={() => updateQty(i, +(l.quantity + step).toFixed(1))}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="num text-right font-bold">{qLine ? formatRupiah(qLine.lineTotal) : "–"}</p>
                </li>
              );
            })}
          </ul>
        )}

        <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-lg font-extrabold">2. Data pemesan dan jadwal (boleh dikosongkan)</legend>
          <label className="text-sm font-medium">
            Nama
            <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          </label>
          <label className="text-sm font-medium">
            No. WhatsApp
            <input
              type="tel"
              inputMode="tel"
              className="input mt-1"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              placeholder="08xx-xxxx-xxxx"
              aria-invalid={phoneInvalid}
              aria-describedby={phoneInvalid ? "phone-error" : undefined}
            />
            {phoneInvalid && (
              <span id="phone-error" className="mt-1 block text-xs text-red-700">
                Nomor WhatsApp tidak valid
              </span>
            )}
          </label>
          <label className="text-sm font-medium">
            Area
            <select className="input mt-1" value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">Pilih area</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
              <option value="Area lain">Area lain</option>
            </select>
          </label>
          <label className="text-sm font-medium">
            Alamat atau patokan
            <input className="input mt-1" value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
          </label>
          <label className="text-sm font-medium">
            Tanggal
            <input type="date" className="input mt-1 min-h-11 min-w-0 appearance-none text-left" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="text-sm font-medium">
            Jam
            <input type="time" className="input mt-1 min-h-11 min-w-0 appearance-none text-left" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <p className="text-xs text-ink-muted sm:col-span-2">
            Data ini disimpan sebagai permintaan pesanan supaya admin bisa menindaklanjutinya, dan ikut dimasukkan ke pesan WhatsApp. Lihat{" "}
            <Link href="/kebijakan-privasi" className="underline">
              kebijakan privasi
            </Link>
            .
          </p>
        </fieldset>
      </div>

      {/* Summary */}
      <aside className="card h-fit space-y-4 lg:sticky lg:top-24 lg:col-span-2" aria-live="polite">
        <h3 className="text-lg">Perkiraan biaya</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Subtotal layanan</dt>
            <dd className="num font-semibold">{formatRupiah(quote.serviceSubtotal)}</dd>
          </div>
          {combo?.applied && (
            <div className="flex justify-between gap-4 text-wa-dark">
              <dt>{combo.applied.label}</dt>
              <dd className="num font-semibold">−{formatRupiah(combo.applied.amount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Biaya transport</dt>
            <dd className="text-right font-semibold">
              {lines.length === 0 ? "–" : quote.transport.status === "free" ? "Gratis" : "Dikonfirmasi admin"}
            </dd>
          </div>
          <div className="flex justify-between border-t-2 border-ink pt-2 text-base">
            <dt className="font-bold">Perkiraan total</dt>
            <dd className="num whitespace-nowrap text-xl font-extrabold">{formatRupiah(quote.estimatedTotal)}</dd>
          </div>
        </dl>

        {lines.length > 0 && quote.minimumOrder.required > 0 && (
          <div>
            <div className="mb-1 flex justify-between gap-3 text-xs text-ink-muted">
              <span>Minimal pemesanan {minimumOrderRules[quote.minimumOrder.category!]?.label.toLowerCase()}</span>
              <span>{formatRupiah(quote.minimumOrder.required)}</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-paper-dark"
              role="progressbar"
              aria-label="Progres minimal pemesanan"
              aria-valuemin={0}
              aria-valuemax={quote.minimumOrder.required}
              aria-valuenow={Math.min(quote.minimumOrder.subtotal, quote.minimumOrder.required)}
            >
              <div
                className={`h-full rounded-full ${quote.minimumOrder.satisfied ? "bg-wa-dark" : "bg-amber-500"}`}
                style={{ width: `${progress}%` }}
              />
            </div>
            {quote.minimumOrder.satisfied ? (
              <p className="mt-2 text-sm font-medium text-wa-dark">Minimal pemesanan sudah terpenuhi.</p>
            ) : (
              <p className="mt-2 text-sm font-medium text-amber-800">
                Tambah layanan senilai {formatRupiah(quote.minimumOrder.shortfall)} lagi untuk memenuhi minimal pemesanan.
              </p>
            )}
          </div>
        )}

        {combo && lines.length > 0 && !combo.applied && combo.distinctServices === combo.required - 1 && (
          <p className="rounded bg-paper p-3 text-sm text-ink">
            Tambah 1 jenis barang lain ({comboNames}) di kunjungan ini untuk mendapat potongan {comboDiscountRule.bps / 100}%.
          </p>
        )}
        {combo?.applied && combo.applied.amount < combo.applied.fullAmount && (
          <p className="text-xs text-ink-muted">
            Potongan disesuaikan supaya pesanan tetap memenuhi minimal pemesanan dan gratis biaya transport.
          </p>
        )}

        {suggestions.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-bold">Bisa ditambahkan</p>
            <ul className="space-y-2">
              {suggestions.map(({ service, item }) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    {item.label} <span className="text-ink-muted">({formatRupiah(item.amount)})</span>
                  </span>
                  <button type="button" className="text-sm font-semibold text-brand hover:underline" onClick={() => addLine(service.id, item.id)}>
                    + Tambah
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {blockingErrors.length > 0 && (
          <ul className="space-y-1 rounded bg-red-50 p-3 text-sm text-red-700" role="alert">
            {blockingErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}

        {serverErrors.length > 0 && (
          <ul className="space-y-1 rounded bg-red-50 p-3 text-sm text-red-700" role="alert">
            {serverErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}

        {/* Honeypot — hidden from people and assistive tech. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>

        <button type="button" className="btn-wa w-full" disabled={!quote.valid || phoneInvalid || submitting} onClick={submit}>
          <WhatsAppIcon /> {submitting ? "Menyimpan…" : "Kirim rincian ke WhatsApp"}
        </button>
        <p className="text-xs leading-relaxed text-ink-muted">
          Ini permintaan pesanan, belum reservasi. Jadwal dan harga akhir dikonfirmasi admin lewat WhatsApp.
        </p>
      </aside>
    </div>
  );
}
