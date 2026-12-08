import { describe, expect, it } from "vitest";
import { parseUtm, sanitizeParams } from "@/lib/analytics";
import { buildWhatsAppUrl, generateBookingReference, normalizePhone, templates } from "@/lib/whatsapp";

describe("whatsapp", () => {
  it("normalises Indonesian phone numbers", () => {
    expect(normalizePhone("0817-7994-4683")).toBe("6281779944683");
    expect(normalizePhone("+62 817 7994 4683")).toBe("6281779944683");
    expect(normalizePhone("81779944683")).toBe("6281779944683");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });

  it("builds an encoded wa.me link to the verified business number", () => {
    const url = buildWhatsAppUrl("Halo & salam\nbaris 2");
    expect(url).toBe("https://wa.me/6281779944683?text=Halo%20%26%20salam%0Abaris%202");
  });

  it("composes the booking message with every required field", () => {
    const msg = templates.booking({
      name: "Rina",
      address: "Jl. Setiabudi, Kota Bandung",
      lines: [{ label: "Cuci Sofa: Sofa standar", quantity: 3, unit: "dudukan" }],
      date: "2026-12-12",
      time: "09:00",
      estimate: 285_000,
      reference: "HC-261212-ABCD",
    });
    for (const part of ["Nama: Rina", "Alamat: Jl. Setiabudi", "Layanan:", "- Cuci Sofa: Sofa standar × 3 dudukan", "Tanggal: 2026-12-12", "Jam: 09:00", "Perkiraan biaya: Rp285.000", "Nomor pemesanan: HC-261212-ABCD", "Mohon konfirmasi jadwal dan harga akhirnya"]) {
      expect(msg).toContain(part);
    }
  });

  it("generates booking references in Asia/Jakarta date", () => {
    // 18:30 UTC on 7 Dec is 01:30 WIB on 8 Dec.
    const ref = generateBookingReference(new Date("2026-12-07T18:30:00Z"), () => 0);
    expect(ref).toBe("HC-261208-AAAA");
    expect(generateBookingReference()).toMatch(/^HC-\d{6}-[A-HJ-NP-Z2-9]{4}$/);
  });
});

describe("analytics privacy", () => {
  it("drops non-whitelisted keys and PII-looking values", () => {
    const out = sanitizeParams({
      service_id: "cuci-sofa",
      name: "Rina",
      phone: "081234567890",
      placement: "0812 3456 7890",
      item_name: "rina@example.com",
      value: 285_000,
      utm_source: "instagram",
    });
    expect(out).toEqual({ service_id: "cuci-sofa", value: 285_000, utm_source: "instagram" });
  });

  it("parses UTM parameters only", () => {
    expect(parseUtm("?utm_source=ig&utm_campaign=promo&foo=bar")).toEqual({ utm_source: "ig", utm_campaign: "promo" });
  });
});
