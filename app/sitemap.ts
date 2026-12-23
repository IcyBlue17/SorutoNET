import type { MetadataRoute } from "next";

import { getMaps } from "@/lib/catalog/items";
import { getMusicCatalog } from "@/lib/catalog/music";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 86400;

const STATIC_PATHS = [
  { path: "", priority: 1, changeFrequency: "daily" as const },
  { path: "/music", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/items", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/items/maps", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/items/kaleidx", priority: 0.7, changeFrequency: "weekly" as const },
  { path: "/items/ref", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/items/tickets", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/badge", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/docs", priority: 0.5, changeFrequency: "monthly" as const },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map(
    ({ path, priority, changeFrequency }) => ({
      url: `${SITE_URL}${path}`,
      lastModified,
      changeFrequency,
      priority,
    }),
  );

  const [songs, maps] = await Promise.allSettled([
    getMusicCatalog("sdgb"),
    getMaps("sdgb"),
  ]);

  if (songs.status === "fulfilled") {
    for (const song of songs.value.songs) {
      entries.push({
        url: `${SITE_URL}/music/${song.musicId}`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  }

  if (maps.status === "fulfilled") {
    for (const map of maps.value) {
      entries.push({
        url: `${SITE_URL}/items/maps/${map.id}`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
