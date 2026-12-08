import { expect, test } from "@playwright/test";

test("home exposes WhatsApp CTA and links to service pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/cuci sofa/i);
  const wa = page.getByTestId("wa-hero");
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/6281779944683\?text=/);
  await page.getByRole("link", { name: "Cuci Sofa", exact: true }).first().click();
  await expect(page).toHaveURL(/\/cuci-sofa$/);
  await expect(page.getByRole("table")).toContainText("Rp95.000");
});

test("estimate calculator enforces minimum order and opens WhatsApp", async ({ page, context }) => {
  // Do not depend on WhatsApp's servers: answer wa.me / api.whatsapp.com locally.
  await context.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) => route.fulfill({ status: 200, body: "ok" }));
  await page.goto("/harga#estimasi");
  const submit = page.getByRole("button", { name: /Kirim rincian ke WhatsApp/ });
  await expect(submit).toBeDisabled();

  // Sofa standar Rp95.000 < minimum Rp150.000
  await page.getByLabel("Layanan").selectOption("cuci-sofa");
  await page.getByLabel("Jenis/ukuran").selectOption("sofa-standard");
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await expect(page.getByText("Tambah layanan senilai Rp55.000 lagi untuk memenuhi minimal pemesanan.")).toBeVisible();
  await expect(submit).toBeDisabled();

  // Nothing is added automatically; the customer increases the quantity.
  await page.getByRole("button", { name: "Tambah Sofa standar" }).click();
  await expect(page.getByText("Minimal pemesanan sudah terpenuhi.")).toBeVisible();
  await expect(page.locator("aside")).toContainText("Rp190.000");

  await page.getByLabel("Nama").fill("Rina");
  await page.getByRole("combobox", { name: /^Area/ }).selectOption("Cimahi");
  await expect(submit).toBeEnabled();

  const popupPromise = context.waitForEvent("page");
  await submit.click();
  const popup = await popupPromise;
  // The tab opens blank first, then navigates to WhatsApp after the booking API answers
  // (503 in CI without a database → falls back to a local reference).
  await popup.waitForURL(/whatsapp\.com|wa\.me/, { waitUntil: "commit" });
  // wa.me redirects to api.whatsapp.com, which re-encodes spaces as "+"; read the parsed param.
  const url = new URL(popup.url());
  expect(url.href).toContain("6281779944683");
  const text = url.searchParams.get("text") ?? "";
  expect(text).toContain("Nama: Rina");
  expect(text).toContain("Perkiraan biaya: Rp190.000");
  expect(text).toMatch(/Nomor pemesanan: HC-\d{6}-[A-Z2-9]{4}/);
});

test("unknown services and unverified areas return 404", async ({ page }) => {
  for (const path of ["/jasa-cleaning/tidak-ada", "/cuci-gorden-palsu", "/area-layanan/dago"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
});

test("combo discount: two kinds of items get 10% off", async ({ page }) => {
  const kursi = await page.goto("/cuci-kursi");
  expect(kursi?.status()).toBe(200);
  await expect(page.getByRole("table")).toContainText("Rp45.000");

  await page.goto("/harga#estimasi");
  const summary = page.locator("aside");
  await page.getByRole("combobox", { name: /^Layanan/ }).selectOption("cuci-sofa");
  await page.getByLabel("Jenis/ukuran").selectOption("sofa-standard");
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await page.getByRole("button", { name: "Tambah Sofa standar" }).click();
  await expect(summary).toContainText("Tambah 1 jenis barang lain");

  await page.getByRole("combobox", { name: /^Layanan/ }).selectOption("cuci-kursi");
  await page.getByLabel("Jenis/ukuran").selectOption("kursi-makan");
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await page.getByRole("button", { name: "Tambah Kursi makan" }).click();
  // 190.000 + 90.000 = 280.000 → −28.000 → 252.000
  await expect(summary).toContainText("Potongan 10% untuk 2 jenis barang");
  await expect(summary).toContainText("Rp28.000");
  await expect(summary).toContainText("Rp252.000");
});

test("service catalog search filters and shows an empty state", async ({ page }) => {
  await page.goto("/jasa-cleaning");
  const search = page.getByPlaceholder(/Cari layanan/);
  await search.fill("kasur");
  await expect(page.getByRole("heading", { name: "Cuci Kasur dan Spring Bed" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cuci Karpet" })).toHaveCount(0);
  await search.fill("zzz");
  await expect(page.getByRole("status")).toContainText("Tidak ada layanan");
});

test("booking API rejects cross-origin posts and client-side prices are ignored", async ({ request, baseURL }) => {
  const evil = await request.post("/api/bookings", {
    headers: { origin: "https://evil.example" },
    data: { lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 2 }] },
  });
  expect(evil.status()).toBe(403);

  const belowMinimum = await request.post("/api/bookings", {
    headers: { origin: baseURL! },
    data: { lines: [{ serviceId: "cuci-sofa", priceItemId: "sofa-standard", quantity: 1, unitPrice: 500000 }] },
  });
  expect(belowMinimum.status()).toBe(422);
});

test("corporate quotation form validates and shows errors", async ({ page }) => {
  await page.goto("/corporate-cleaning");
  await page.getByRole("link", { name: "Minta penawaran", exact: true }).click();
  await expect(page).toHaveURL(/\/request-quotation$/);
  await page.getByRole("button", { name: "Kirim permintaan penawaran" }).click();
  await expect(page.getByRole("alert").first()).toContainText("nama perusahaan wajib diisi");

  await page.getByLabel(/Nama perusahaan/).fill("Villa Sejuk");
  await page.getByLabel(/Nama kontak/).fill("Budi");
  await page.getByLabel(/No. WhatsApp/).fill("081234567890");
  await page.getByLabel(/Jenis usaha/).selectOption("Airbnb / villa");
  await page.getByLabel(/Lokasi properti/).fill("Lembang");
  await page.getByLabel("Cuci Kasur dan Spring Bed").check();
  await page.getByRole("button", { name: "Kirim permintaan penawaran" }).click();
  // Without a database (CI) the API answers 503: the form keeps the data and offers WhatsApp.
  await expect(page.getByRole("link", { name: "Kirim lewat WhatsApp" }).or(page.getByText("Permintaan penawaran terkirim"))).toBeVisible();
});
