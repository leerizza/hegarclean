import { test } from "@playwright/test";

// Not an assertion suite: captures full-page screenshots for manual layout review.
test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=<dir> to capture");

for (const path of ["/", "/cuci-sofa", "/cuci-karpet", "/harga", "/jasa-cleaning", "/area-layanan/lembang"]) {
  test(`screenshot ${path}`, async ({ page }, info) => {
    await page.goto(path);
    const name = path === "/" ? "home" : path.slice(1).replace(/\//g, "_");
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/${info.project.name}-${name}.png`, fullPage: true });
  });
}
