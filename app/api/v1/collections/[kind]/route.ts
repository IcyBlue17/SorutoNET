import {
  errorResponse,
  fail,
  getBoolParam,
  getParam,
  ok,
  pageFromParams,
} from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { isCollectionKind } from "@/lib/catalog/kinds";
import { listCollectibles, queryAllCollections } from "@/lib/catalog/collections";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  try {
    const { kind } = await params;
    if (kind !== "all" && !isCollectionKind(kind)) {
      return fail(`未知的收藏品类型：${kind}`, { status: 400, code: "INVALID_KIND" });
    }
    const query = new URL(request.url).searchParams;
    const region = parseRegion(getParam(query, "region"));
    const { page, pageSize } = pageFromParams(query, { pageSize: 48 });
    const options = {
      q: getParam(query, "q"),
      genre: getParam(query, "genre"),
      sort: getParam(query, "sort"),
      page,
      pageSize,
      includePseudo: getBoolParam(query, "includePseudo"),
    };
    const result =
      kind === "all"
        ? await queryAllCollections(region, options)
        : await listCollectibles(region, kind, options);
    return ok(result, { region, kind });
  } catch (error) {
    return errorResponse(error);
  }
}
