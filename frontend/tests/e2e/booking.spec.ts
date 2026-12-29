import { expect, test, type Page } from "@playwright/test";

test("home exposes WhatsApp CTA and links to service pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/cuci sofa/i);
  const wa = page.getByTestId("wa-hero");
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/6281779944683\?text=/);
  await page.getByRole("link", { name: "Cuci Sofa", exact: true }).first().click();
  await expect(page).toHaveURL(/\/cuci-sofa$/);
  await expect(page.getByRole("table")).toContainText("Rp95.000");
});

/** Sofa standar ×2 (Rp190.000) with synthetic contact data. */
async function fillValidOrder(page: Page) {
  await page.goto("/harga#estimasi");
  await page.getByLabel("Layanan").selectOption("cuci-sofa");
  await page.getByLabel("Jenis/ukuran").selectOption("sofa-standard");
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await page.getByRole("button", { name: "Tambah Sofa standar" }).click();
  await page.getByLabel("Nama").fill("Uji Sintetis");
  await page.getByRole("combobox", { name: /^Area/ }).selectOption("Cimahi");
}

const submitButton = (page: Page) => page.getByRole("button", { name: "Kirim permintaan pesanan" });

test.beforeEach(async ({ context }) => {
  // Never reach WhatsApp's servers from tests: answer wa.me / api.whatsapp.com locally.
  await context.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) => route.fulfill({ status: 200, body: "ok" }));
});

test("estimate calculator enforces minimum order and requires a WhatsApp number", async ({ page }) => {
  await page.goto("/harga#estimasi");
  const submit = submitButton(page);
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

  // Valid order but no contact: cannot be stored.
  await expect(submit).toBeDisabled();
  await expect(page.getByText("Isi nomor WhatsApp di langkah 2")).toBeVisible();
  const phone = page.getByLabel(/No\. WhatsApp/);
  await phone.fill("022-1234567"); // landline
  await expect(page.getByText("Nomor WhatsApp tidak valid")).toBeVisible();
  await expect(submit).toBeDisabled();
  await phone.fill("0812-0000-0001");
  await expect(submit).toBeEnabled();

  // Direct consultation stays available without the form.
  await expect(page.getByTestId("wa-estimate-consult")).toHaveAttribute("href", /^https:\/\/wa\.me\/6281779944683\?text=/);
});

test("stored request shows the server reference and says the schedule is not confirmed yet", async ({ page }) => {
  await page.route("**/api/bookings", (route) =>
    route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ reference: "HC-261209-TEST", estimatedTotal: 190000 }) }),
  );
  await fillValidOrder(page);
  await page.getByLabel(/No\. WhatsApp/).fill("0812-0000-0001");
  await submitButton(page).click();

  const status = page.getByRole("status").filter({ hasText: "Permintaan pesanan tercatat" });
  await expect(status).toBeVisible();
  await expect(status).toContainText("HC-261209-TEST");
  await expect(status).toContainText("belum jadwal yang dikonfirmasi");
  const wa = page.getByTestId("wa-booking-stored");
  const text = new URL((await wa.getAttribute("href"))!).searchParams.get("text") ?? "";
  expect(text).toContain("Nomor permintaan: HC-261209-TEST");
  expect(text).toContain("Perkiraan biaya: Rp190.000");
});

for (const [status, reason] of [
  [503, "sedang tidak bisa menyimpan"],
  [429, "Terlalu banyak permintaan"],
] as const) {
  test(`API ${status}: no reference is shown and WhatsApp is offered as a fallback`, async ({ page, context }) => {
    await page.route("**/api/bookings", (route) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ error: "x" }) }),
    );
    await fillValidOrder(page);
    await page.getByLabel(/No\. WhatsApp/).fill("0812-0000-0001");
    await submitButton(page).click();

    const alert = page.getByRole("alert").filter({ hasText: "Permintaan belum tercatat" });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(reason);
    await expect(page.getByText(/HC-\d{6}-/)).toHaveCount(0);

    const fallback = page.getByTestId("wa-booking-fallback");
    const popupPromise = context.waitForEvent("page");
    await fallback.click();
    const popup = await popupPromise;
    await popup.waitForURL(/whatsapp\.com|wa\.me/, { waitUntil: "commit" });
    // wa.me redirects to api.whatsapp.com, which re-encodes spaces as "+"; read the parsed param.
    const text = new URL(popup.url()).searchParams.get("text") ?? "";
    expect(text).toContain("Nama: Uji Sintetis");
    expect(text).toContain("belum tercatat di sistem website");
    expect(text).not.toMatch(/HC-\d{6}/);
  });
}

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

test("carpet calculator: size with decimals, sides, and validation", async ({ page }) => {
  await page.goto("/harga#estimasi");
  await page.getByRole("combobox", { name: /^Layanan/ }).selectOption("cuci-karpet");
  const sides = page.getByLabel("Jumlah sisi");
  await expect(sides).toHaveValue("karpet-dua-sisi");
  const add = page.getByRole("button", { name: "Tambah", exact: true });
  const preview = page.getByTestId("carpet-preview");
  await expect(add).toBeDisabled();

  await page.getByLabel("Panjang (meter)").fill("0");
  await expect(page.getByText("Panjang harus lebih dari 0 meter")).toBeVisible();
  await page.getByLabel("Panjang (meter)").fill("1,5");
  await page.getByLabel("Lebar (meter)").fill("2.5");
  await expect(preview).toContainText("3,75 m²");
  await expect(preview).toContainText("Rp240.000");
  await sides.selectOption("karpet-satu-sisi");
  await expect(preview).toContainText("3,75 m²");
  await expect(preview).toContainText("Rp120.000");
  await sides.selectOption("karpet-dua-sisi");
  await add.click();
  await expect(page.locator("aside")).toContainText("Rp240.000");
  await expect(page.getByText("Karpet dua sisi, 1,5 × 2,5 m (3,75 m²)", { exact: true })).toBeVisible();

  const href = (await page.getByTestId("wa-estimate-consult").getAttribute("href"))!;
  const text = new URL(href).searchParams.get("text") ?? "";
  expect(text).toContain("- Cuci Karpet: Karpet dua sisi, 1,5 × 2,5 m (3,75 m²) × 1 lembar");
  expect(text).toContain("Perkiraan biaya: Rp240.000");

  // No sideways scrolling on narrow screens.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
