import { OPENAPI_SPEC } from "@/lib/openapi";

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(OPENAPI_SPEC), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400",
      "access-control-allow-origin": "*",
    },
  });
}
