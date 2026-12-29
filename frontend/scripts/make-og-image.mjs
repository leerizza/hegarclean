// Builds public/images/og-default.jpg (1200×630) from the real logo and brand
// colours. No stock photography. Run: node scripts/make-og-image.mjs (Node ≥ 22.18)
import sharp from "sharp";
import { CARPET_RATE_PER_SIDE } from "../src/config/carpet-pricing.ts";

const W = 1200;
const H = 630;
const ink = "#16242C";
const brand = "#216D93";
const paper = "#F5F3EE";

const carpet = `Rp${CARPET_RATE_PER_SIDE.toLocaleString("id-ID")}/m² per sisi`;

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="${paper}"/>
  <rect x="0" y="${H - 96}" width="${W}" height="96" fill="${brand}"/>
  <text x="250" y="140" font-family="DejaVu Sans, Arial, sans-serif" font-size="52" font-weight="700" fill="${ink}">Hegar Clean</text>
  <text x="250" y="186" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" font-style="italic" fill="#4E5D65">Kebersihan sebagian dari ketagihan</text>
  <text x="80" y="300" font-family="DejaVu Sans, Arial, sans-serif" font-size="50" font-weight="700" fill="${ink}">Cuci sofa, kasur, dan karpet</text>
  <text x="80" y="362" font-family="DejaVu Sans, Arial, sans-serif" font-size="50" font-weight="700" fill="${ink}">panggilan di Bandung</text>
  <line x1="80" y1="408" x2="${W - 80}" y2="408" stroke="#DDD8CD" stroke-width="2"/>
  <text x="80" y="460" font-family="DejaVu Sans, Arial, sans-serif" font-size="24" fill="#4E5D65">Sofa mulai Rp95.000/dudukan  ·  Kasur mulai Rp235.000  ·  Karpet ${carpet}</text>
  <text x="80" y="${H - 36}" font-family="DejaVu Sans, Arial, sans-serif" font-size="32" font-weight="700" fill="#FFFFFF">WhatsApp 0817-7994-4683</text>
  <text x="${W - 80}" y="${H - 36}" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="26" fill="#FFFFFF">Bandung · Cimahi · Lembang</text>
</svg>`;

const logo = await sharp("public/images/logo-192.webp").resize(140, 140).png().toBuffer();
const mask = Buffer.from(`<svg width="140" height="140"><circle cx="70" cy="70" r="70" fill="#fff"/></svg>`);
const round = await sharp(logo).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();

await sharp(Buffer.from(svg))
  .composite([{ input: round, left: 80, top: 62 }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile("public/images/og-default.jpg");
console.log("wrote public/images/og-default.jpg");
