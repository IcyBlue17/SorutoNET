import { errorResponse, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { ticketsData } from "@/lib/items-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    return ok(await ticketsData(region), { region });
  } catch (error) {
    return errorResponse(error);
  }
}
