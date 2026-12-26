import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@sentry/nextjs"],
  // The catalog CDN already serves WebP; load it directly instead of via Vercel image optimization.
  images: { unoptimized: true },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  outputFileTracingIncludes: {
    "/api/card": ["./public/card-assets/**/*", "./public/kira-frames/**/*"],
    "/api/title": ["./public/card-assets/**/*"],
  },
  // Vercel runs on glibc; skip the musl sharp binaries that can never load.
  outputFileTracingExcludes: {
    "/*": ["./node_modules/@img/*linuxmusl*/**/*"],
  },
  async headers() {
    // These pages depend only on the URL; let Vercel's CDN cache them to avoid cold starts.
    const cachedPageSources = [
      "/",
      "/music",
      "/music/:id",
      "/collections/:kind/:id",
      "/items",
      "/items/:path*",
    ];
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/kira-frames/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/default-frame/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
      {
        source: "/card-assets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        ],
      },
      ...cachedPageSources.map((source) => ({
        source,
        headers: [
          {
            key: "Vercel-CDN-Cache-Control",
            value: "s-maxage=600, stale-while-revalidate=86400",
          },
        ],
      })),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  org: "hakuro-network-inc",
  project: "sorutonet",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
});
