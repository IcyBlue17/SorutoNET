import { errorResponse, getBoolParam, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getMaps } from "@/lib/catalog/items";
import { mapsLiteData } from "@/lib/items-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    if (getBoolParam(params, "lite")) {
      return ok(await mapsLiteData(region), { region });
    }
    const maps = await getMaps(region);
    return ok({ region, count: maps.length, maps }, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
