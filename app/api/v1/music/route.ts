import {
  errorResponse,
  getBoolParam,
  getListParam,
  getNumberParam,
  getParam,
  ok,
  pageFromParams,
} from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { listMusic } from "@/lib/catalog/music";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = parseRegion(getParam(params, "region"));
    const { page, pageSize } = pageFromParams(params, { pageSize: 24 });

    const difficulties = [...getListParam(params, "difficulty"), ...getListParam(params, "difficulties")]
      .map((value) => Number.parseInt(value, 10))
      .filter((value) => Number.isFinite(value));
    const versions = [...getListParam(params, "version"), ...getListParam(params, "versions")]
      .map((value) => Number.parseInt(value, 10))
      .filter((value) => Number.isFinite(value));
    const levels = [...getListParam(params, "level"), ...getListParam(params, "levels")];
    const types = [...getListParam(params, "type"), ...getListParam(params, "types")].map((t) =>
      t.toLowerCase(),
    );
    const genres = [...getListParam(params, "genre"), ...getListParam(params, "genres")];
    const versionScope = getParam(params, "versionScope") === "song" ? "song" : "chart";

    const result = await listMusic(region, {
      q: getParam(params, "q"),
      types,
      difficulties,
      levels,
      minConstant: getNumberParam(params, "minConstant"),
      maxConstant: getNumberParam(params, "maxConstant"),
      versions,
      versionScope,
      genres,
      sort: getParam(params, "sort"),
      page,
      pageSize,
      includeDisabled: getBoolParam(params, "includeDisabled"),
    });
    return ok(result, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
