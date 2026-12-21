import { errorResponse, fail, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getKaleidxGate } from "@/lib/catalog/items";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await params;
    const id = Number.parseInt(rawId, 10);
    if (!Number.isFinite(id)) {
      return fail("门 id 必须是整数", { status: 400, code: "INVALID_ID" });
    }
    const query = new URL(request.url).searchParams;
    const region = parseRegion(getParam(query, "region"));
    const gate = await getKaleidxGate(region, id);
    return ok({ region, gate }, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
