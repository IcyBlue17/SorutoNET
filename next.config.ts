import type { NextConfig } from "next";

const upstreamBase = process.env.CATALOG_V3_BASE_URL || "https://prism-catalog.naominet.cv";
let upstreamHost = "prism-catalog.naominet.cv";
try {
  upstreamHost = new URL(upstreamBase).hostname;
} catch {
  upstreamHost = "prism-catalog.naominet.cv";
}

const remotePatterns = [
  { protocol: "https" as const, hostname: upstreamHost },
  ...(upstreamHost !== "prism-catalog.naominet.cv"
    ? [{ protocol: "https" as const, hostname: "prism-catalog.naominet.cv" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2592000,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        ],
      },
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

export default nextConfig;
