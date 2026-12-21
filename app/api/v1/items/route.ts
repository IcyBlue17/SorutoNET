import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { itemsSummary } from "@/lib/catalog/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const summary = await itemsSummary(region);
    return ok(summary, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
