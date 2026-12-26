import { errorResponse, fail, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { isCollectionKind } from "@/lib/catalog/kinds";
import { getCollectible } from "@/lib/catalog/collections";
import { parseId } from "@/lib/params";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  try {
    const { kind, id: rawId } = await params;
    if (!isCollectionKind(kind)) {
      return fail(`未知的收藏品类型：${kind}`, { status: 400, code: "INVALID_KIND" });
    }
    const id = parseId(rawId);
    if (id === null) {
      return fail("收藏品 id 必须是整数", { status: 400, code: "INVALID_ID" });
    }
    const query = new URL(request.url).searchParams;
    const region = parseRegion(getParam(query, "region"));
    const item = await getCollectible(region, kind, id);
    return ok(item);
  } catch (error) {
    return errorResponse(error);
  }
}
