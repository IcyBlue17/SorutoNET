import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getMusicCatalog, musicFacets } from "@/lib/catalog/music";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const catalog = await getMusicCatalog(region);
    return ok(musicFacets(catalog), { region });
  } catch (error) {
    return errorResponse(error);
  }
}
