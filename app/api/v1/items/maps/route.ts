import { errorResponse, getBoolParam, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getMaps } from "@/lib/catalog/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const maps = await getMaps(region);
    if (getBoolParam(params, "lite")) {
      const lite = maps.map((map) => ({
        id: map.id,
        name: map.name,
        infoName: map.infoName,
        isCollabo: map.isCollabo,
        isInfinity: map.isInfinity,
        netOpenName: map.netOpenName,
        maxDistance: map.maxDistance,
        color: map.color,
        bonusMusic: map.bonusMusic ? { id: map.bonusMusic.id, str: map.bonusMusic.str } : undefined,
        infoImageUrl: map.infoImageUrl,
        imageUrl: map.imageUrl,
      }));
      return ok({ region, count: lite.length, maps: lite }, { region });
    }
    return ok({ region, count: maps.length, maps }, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
