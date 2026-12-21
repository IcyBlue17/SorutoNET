import { errorResponse, fail, getParam } from "@/lib/api";
import { mediaUrl } from "@/lib/catalog/upstream";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const region = getParam(params, "region");
    const path = getParam(params, "path");

    if (region !== "sdgb" && region !== "sdga") {
      return fail("无效的区服", { status: 400, code: "INVALID_REGION" });
    }
    if (
      !path ||
      !path.startsWith(`v3/regions/${region}/ma2/`) ||
      !path.endsWith(".ma2") ||
      path.includes("..") ||
      path.includes("\\")
    ) {
      return fail("无效的谱面路径", { status: 400, code: "INVALID_PATH" });
    }
    const url = mediaUrl(path);
    if (!url) {
      return fail("无效的谱面路径", { status: 400, code: "INVALID_PATH" });
    }

    const upstream = await fetch(url, { cache: "force-cache" });
    if (!upstream.ok) {
      return fail(`上游返回 HTTP ${upstream.status}`, {
        status: 502,
        code: "UPSTREAM_HTTP_ERROR",
      });
    }
    const filename = path.split("/").pop() ?? "chart.ma2";
    const buffer = await upstream.arrayBuffer();
    return new Response(buffer, {
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename="${filename}"`,
        "content-length": String(buffer.byteLength),
        "cache-control": "public, max-age=86400, s-maxage=86400",
        "access-control-allow-origin": "*",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
