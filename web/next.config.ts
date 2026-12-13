import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// cacheComponents stays off: OpenNext warns it is not fully supported on Cloudflare yet (opennextjs-cloudflare#1318).
const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next", // local: one build dir per dev server
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    const security = [{ source: "/:path*", headers: [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ] }];
    if (process.env.NODE_ENV !== "development") return security;
    // Local dev only: Safari kept an old stylesheet (same URL across edits) and showed a broken page. Never cache it in dev.
    return [...security, { source: "/:prefix/_next/static/:path*", headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }] },
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }] }];
  },
  // The asset prefix changes at every dev-server start, so the stylesheet gets a new address Safari has never cached.
  ...(process.env.NODE_ENV === "development" && { assetPrefix: `/fresh-${Date.now().toString(36)}` }),
  // The dev disk cache kept serving an old globals.css after edits and restarts: off.
  experimental: { turbopackFileSystemCacheForDev: false },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
