import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { collectionsSummary } from "@/lib/catalog/collections";
import { collectionListResponse } from "@/lib/collection-list";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const kind = getParam(params, "kind");

    if (!kind) {
      const region = parseRegion(getParam(params, "region"));
      const summaries = await collectionsSummary(region);
      return ok({ region, kinds: summaries });
    }
    return await collectionListResponse(kind, params);
  } catch (error) {
    return errorResponse(error);
  }
}
