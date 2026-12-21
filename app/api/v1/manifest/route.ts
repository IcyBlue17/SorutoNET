import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { catalogSummary } from "@/lib/catalog/upstream";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const summary = await catalogSummary(region);
    return ok(summary);
  } catch (error) {
    return errorResponse(error);
  }
}
