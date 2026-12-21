import { errorResponse, fail, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getSong } from "@/lib/catalog/music";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await params;
    const id = Number.parseInt(rawId, 10);
    if (!Number.isFinite(id)) {
      return fail("乐曲 id 必须是整数", { status: 400, code: "INVALID_ID" });
    }
    const query = new URL(request.url).searchParams;
    const region = parseRegion(getParam(query, "region"));
    const song = await getSong(region, id);
    return ok(song, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
