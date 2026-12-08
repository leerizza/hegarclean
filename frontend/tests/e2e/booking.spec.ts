import { expect, test } from "@playwright/test";

test("home exposes WhatsApp CTA and links to service pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Cuci Sofa");
  const wa = page.getByTestId("wa-hero");
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/6281779944683\?text=/);
  await page.getByRole("link", { name: "Cuci Sofa", exact: true }).first().click();
  await expect(page).toHaveURL(/\/cuci-sofa$/);
  await expect(page.getByRole("table")).toContainText("Rp95.000");
});

test("estimate calculator enforces minimum order and opens WhatsApp", async ({ page, context }) => {
  await page.goto("/harga#estimasi");
  const submit = page.getByRole("button", { name: /Kirim permintaan via WhatsApp/ });
  await expect(submit).toBeDisabled();

  // Sofa standar Rp95.000 < minimum Rp150.000
  await page.getByLabel("Layanan").selectOption("cuci-sofa");
  await page.getByLabel("Jenis / ukuran").selectOption("sofa-standard");
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await expect(page.getByText("Tambahkan layanan senilai Rp55.000 lagi untuk memenuhi minimum pemesanan.")).toBeVisible();
  await expect(submit).toBeDisabled();

  // Nothing is added automatically; the customer increases the quantity.
  await page.getByRole("button", { name: "Tambah Sofa standar" }).click();
  await expect(page.getByText("Minimum pemesanan terpenuhi.")).toBeVisible();
  await expect(page.locator("aside")).toContainText("Rp190.000");

  await page.getByLabel("Nama").fill("Rina");
  await page.getByLabel("Area").selectOption("Cimahi");
  await expect(submit).toBeEnabled();

  const popupPromise = context.waitForEvent("page");
  await submit.click();
  const popup = await popupPromise;
  // wa.me redirects to api.whatsapp.com, which re-encodes spaces as "+"; read the parsed param.
  const url = new URL(popup.url());
  expect(url.href).toContain("6281779944683");
  const text = url.searchParams.get("text") ?? "";
  expect(text).toContain("Nama: Rina");
  expect(text).toContain("Estimasi harga: Rp190.000");
  expect(text).toMatch(/Nomor booking: HC-\d{6}-[A-Z2-9]{4}/);
});

test("draft services and unknown pages return 404", async ({ page }) => {
  for (const path of ["/jasa-cleaning/rumah", "/cuci-kursi", "/area-layanan/dago"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
});

test("service catalog search filters and shows an empty state", async ({ page }) => {
  await page.goto("/jasa-cleaning");
  const search = page.getByPlaceholder(/Cari layanan/);
  await search.fill("kasur");
  await expect(page.getByRole("heading", { name: "Cuci Kasur & Spring Bed" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cuci Karpet" })).toHaveCount(0);
  await search.fill("zzz");
  await expect(page.getByRole("status")).toContainText("Tidak ada layanan");
});
