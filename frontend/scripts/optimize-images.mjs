// Converts source images in assets/images/src into responsive WebP files.
// Usage: npm run images
import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
import path from "node:path";

const SRC = path.resolve("assets/images/src");
const OUT = path.resolve("public/images");
const WIDTHS = { logo: [96, 192], default: [640, 1080, 1400] };

await mkdir(OUT, { recursive: true });
for (const file of await readdir(SRC)) {
  const name = path.parse(file).name;
  const widths = WIDTHS[name] ?? WIDTHS.default;
  for (const w of widths) {
    const out = path.join(OUT, `${name}-${w}.webp`);
    await sharp(path.join(SRC, file)).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
    console.log("wrote", path.relative(process.cwd(), out));
  }
}
