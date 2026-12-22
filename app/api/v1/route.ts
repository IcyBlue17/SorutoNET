import { ok } from "@/lib/api";
import { REGIONS } from "@/lib/catalog/regions";
import { UPSTREAM_BASE } from "@/lib/catalog/upstream";
import { COLLECTION_KINDS } from "@/lib/catalog/kinds";

export const dynamic = "force-static";

export async function GET() {
  return ok({
    name: "SorutoNET API",
    version: "v1",
    description: "maimai DX 收藏品、物品与乐曲信息查询接口（数据来自 Catalog V3）",
    upstream: UPSTREAM_BASE,
    regions: REGIONS,
    collections: Object.entries(COLLECTION_KINDS).map(([kind, config]) => ({
      kind,
      label: config.label,
      description: config.description,
    })),
    endpoints: {
      openapi: "/api/openapi.json",
      regions: "/api/v1/regions",
      manifest: "/api/v1/manifest?region=sdgb",
      collections: "/api/v1/collections?region=sdgb&kind=plate&q=&genre=&sort=&page=1&pageSize=48",
      collection: "/api/v1/collections/{kind}?region=sdgb",
      collectionItem: "/api/v1/collections/{kind}/{id}?region=sdgb",
      music: "/api/v1/music?region=sdgb&q=&type=standard,dx,utage&difficulty=0,3,4&level=13,13+,14&minConstant=13&maxConstant=14.9&version=25000&versionScope=chart&genre=&sort=relevance&page=1&pageSize=24",
      song: "/api/v1/music/{musicId}?region=sdgb",
      items: "/api/v1/items?region=sdgb",
      maps: "/api/v1/items/maps?region=sdgb",
      map: "/api/v1/items/maps/{id}?region=sdgb",
      tickets: "/api/v1/items/tickets?region=sdgb",
      kaleidx: "/api/v1/items/kaleidx?region=sdgb",
      kaleidxGate: "/api/v1/items/kaleidx/{id}?region=sdgb",
      ref: "/api/v1/items/ref/{loginBonus|closeness|class}?region=sdgb",
    },
  });
}
