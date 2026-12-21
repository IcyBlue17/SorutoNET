import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getKaleidx } from "@/lib/catalog/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const gates = await getKaleidx(region);
    return ok({ region, count: gates.length, gates }, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
