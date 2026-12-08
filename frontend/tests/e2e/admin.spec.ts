import { expect, test } from "@playwright/test";

// CI has no Supabase Auth configuration: the dashboard must stay closed and say so.
test("admin pages require sign-in and are never indexed", async ({ page }) => {
  for (const path of ["/admin", "/admin/bookings", "/admin/leads", "/admin/staff", "/admin/bookings/HC-261208-ABCD"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/admin\/login$/);
  }
  await expect(page.getByRole("heading", { name: "Dashboard admin" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("belum diaktifkan");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  // The public site header is not part of the admin area.
  await expect(page.getByRole("link", { name: "Harga" })).toHaveCount(0);
});

test("robots.txt keeps crawlers out of /admin", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toMatch(/Disallow: \/admin/);
});
