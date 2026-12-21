import { errorResponse, fail, getParam, ok } from "@/lib/api";
import { parseRegion } from "@/lib/catalog/regions";
import { getRefTable, isRefTableName } from "@/lib/catalog/items";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ table: string }> },
) {
  try {
    const { table } = await params;
    if (!isRefTableName(table)) {
      return fail(
        `未知的参考表：${table}（可选 loginBonus / closeness / class）`,
        { status: 400, code: "INVALID_TABLE" },
      );
    }
    const query = new URL(request.url).searchParams;
    const region = parseRegion(getParam(query, "region"));
    const data = await getRefTable(region, table);
    return ok(data, { region });
  } catch (error) {
    return errorResponse(error);
  }
}
