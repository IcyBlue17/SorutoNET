import type { MetadataRoute } from "next";

const BASE_URL = "https://maimaidx.app";

const STATIC_PATHS = [
  { path: "", priority: 1, changeFrequency: "daily" as const },
  { path: "/music", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/items", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/items/maps", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/items/kaleidx", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/items/ref", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/items/tickets", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/docs", priority: 0.5, changeFrequency: "monthly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return STATIC_PATHS.map(({ path, priority, changeFrequency }) => ({
    url: `${BASE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
