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
import {
  collectionsSummary,
  listCollectibles,
  queryAllCollections,
} from "@/lib/catalog/collections";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const kind = getParam(params, "kind");

    if (!kind) {
      const summaries = await collectionsSummary(region);
      return ok({ region, kinds: summaries });
    }
    if (kind !== "all" && !isCollectionKind(kind)) {
      return fail(`未知的收藏品类型：${kind}`, { status: 400, code: "INVALID_KIND" });
    }
    const { page, pageSize } = pageFromParams(params, { pageSize: 48 });
    const query = {
      q: getParam(params, "q"),
      genre: getParam(params, "genre"),
      sort: getParam(params, "sort"),
      page,
      pageSize,
      includePseudo: getBoolParam(params, "includePseudo"),
    };
    const result =
      kind === "all"
        ? await queryAllCollections(region, query)
        : await listCollectibles(region, kind, query);
    return ok(result, { region, kind });
  } catch (error) {
    return errorResponse(error);
  }
}
