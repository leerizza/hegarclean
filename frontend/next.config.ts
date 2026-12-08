import type { NextConfig } from "next";
import redirectList from "./src/config/redirects.json";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Permanent redirects for renamed/legacy URLs — see src/config/redirects.ts
    return redirectList.map((r) => ({ source: r.from, destination: r.to, permanent: true }));
  },
};

export default nextConfig;
