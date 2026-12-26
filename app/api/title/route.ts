import { getCollectible } from "@/lib/catalog/collections";
import { parseRegion } from "@/lib/catalog/regions";
import type { RegionId, TitleRarity } from "@/lib/catalog/types";
import { renderTitlePng } from "@/lib/title/render";

export const dynamic = "force-dynamic";

const RARITIES: ReadonlySet<string> = new Set<TitleRarity>([
  "normal",
  "bronze",
  "silver",
  "gold",
  "rainbow",
]);

function parseRarity(value: string | null): TitleRarity | null {
  if (!value || !RARITIES.has(value)) return null;
  return value as TitleRarity;
}

async function resolveTitle(
  region: RegionId,
  params: URLSearchParams,
): Promise<{ name: string; rarity: TitleRarity }> {
  const idParam = params.get("id");
  if (idParam) {
    const id = Number.parseInt(idParam, 10);
    if (Number.isFinite(id) && id >= 0) {
      try {
        const title = await getCollectible(region, "title", id);
        if (title?.name) {
          return {
            name: title.name,
            rarity: parseRarity(params.get("rarity")) ?? title.rarity ?? "normal",
          };
        }
      } catch {
        // fall through to explicit name / default
      }
    }
  }
  const name = (params.get("name") || "").trim().slice(0, 512) || "新人出道";
  return { name, rarity: parseRarity(params.get("rarity")) ?? "normal" };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const region = parseRegion(params.get("region"));
  try {
    const { name, rarity } = await resolveTitle(region, params);
    const png = await renderTitlePng(name, rarity, region);
    const cacheControl = params.has("id")
      ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
      : "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800";
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": cacheControl,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
