import { expect, test, type Locator } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  // Never reach WhatsApp's servers from tests.
  await context.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) => route.fulfill({ status: 200, body: "ok" }));
});

test("/booking permanently redirects to the estimate calculator; /harga stays canonical", async ({ page, request }) => {
  const res = await request.get("/booking", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toBe("/harga#estimasi");

  await page.goto("/booking");
  await expect(page).toHaveURL(/\/harga#estimasi$/);
  await expect(page.locator("#estimasi")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Kirim permintaan pesanan" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/harga$/);
});

test("/api/health answers with a bare status only", async ({ request }) => {
  const res = await request.get("/api/health");
  // CI has no database: 503 + unavailable. With a database: 200 + ok.
  expect([200, 503]).toContain(res.status());
  expect(res.headers()["cache-control"]).toBe("no-store");
  expect(res.headers()["x-robots-tag"]).toBe("noindex");
  const text = await res.text();
  expect(JSON.parse(text)).toEqual({ status: res.status() === 200 ? "ok" : "unavailable" });
  for (const leak of ["pooler", "supabase", "6543", "ipHashSalt", "database", "hint"]) expect(text).not.toContain(leak);
});

/** WCAG contrast between an element's text colour and the first opaque background behind it. */
async function contrastOf(el: Locator): Promise<number> {
  return el.evaluate((node) => {
    const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) =>
      [r!, g!, b!]
        .map((v) => v / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
    let bg: number[] = [255, 255, 255];
    for (let n: Element | null = node; n; n = n.parentElement) {
      const c = rgb(getComputedStyle(n).backgroundColor);
      if (c.length === 3 || (c.length === 4 && c[3] === 1)) {
        bg = c.slice(0, 3);
        break;
      }
    }
    const [hi, lo] = [lum(rgb(getComputedStyle(node).color)), lum(bg)].sort((a, b) => b - a);
    return (hi! + 0.05) / (lo! + 0.05);
  });
}

test("WhatsApp buttons keep at least 4.5:1 contrast: default, hover and focus", async ({ page }, info) => {
  await page.goto("/");
  const buttons = [page.locator("main a.btn-wa").first()];
  // Sticky bar is mobile only; the header button is desktop only.
  if (info.project.name === "mobile") buttons.push(page.locator("a.btn-wa:visible").last());
  for (const button of buttons) {
    await expect(button).toBeVisible();
    expect(await contrastOf(button), "default").toBeGreaterThanOrEqual(4.5);
    await button.focus();
    expect(await contrastOf(button), "focus").toBeGreaterThanOrEqual(4.5);
    if (info.project.name === "desktop") {
      await button.hover();
      await page.waitForTimeout(250); // colour transition
      expect(await contrastOf(button), "hover").toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("subscription savings text has at least 4.5:1 contrast", async ({ page }) => {
  await page.goto("/langganan");
  const savings = page.getByText(/Rp[\d.]+ lebih murah dari pesan satuan/).first();
  await expect(savings).toBeVisible();
  expect(await contrastOf(savings)).toBeGreaterThanOrEqual(4.5);
});
