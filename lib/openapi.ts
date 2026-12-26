import { CLASS_LABELS, DAN_LABELS } from "@/lib/catalog/kinds";

const okResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/OkEnvelope" },
    },
  },
});

const errorResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorEnvelope" },
    },
  },
});

const regionParam = { $ref: "#/components/parameters/RegionQuery" };
const pageParam = { $ref: "#/components/parameters/PageQuery" };

const collectionSortParam = {
  name: "sort",
  in: "query",
  description: "排序方式：default（默认）、id_asc（ID 升序）、id_desc（ID 降序）、name（按名称排序）",
  schema: {
    type: "string",
    enum: ["default", "id_asc", "id_desc", "name"],
    default: "default",
  },
  example: "id_asc",
};

const collectionPageSizeParam = {
  name: "pageSize",
  in: "query",
  description: "每页数量，最大 200",
  schema: { type: "integer", minimum: 1, maximum: 200, default: 48 },
  example: 48,
};

const includePseudoParam = {
  name: "includePseudo",
  in: "query",
  description: "是否包含伪收藏品（Pseudo），默认 false",
  schema: { type: "boolean", default: false },
  example: false,
};

const collectionQueryParams = [
  {
    name: "q",
    in: "query",
    description: "关键词搜索（按 ID / 名称 / 说明等匹配，不区分大小写、全半角与平假名/片假名）",
    schema: { type: "string" },
    example: "",
  },
  {
    name: "genre",
    in: "query",
    description: "按分类（genre）筛选",
    schema: { type: "string" },
    example: "",
  },
  collectionSortParam,
  pageParam,
  collectionPageSizeParam,
  includePseudoParam,
];

const collectionKindValues = ["all", "plate", "title", "icon", "chara", "partner", "frame"];

export const OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "SorutoNET API",
    version: "1.0.0",
    description: [
      "SorutoNET 提供舞萌DX（maimai DX）国服（`sdgb`）与国际服（`sdga`）的收藏品、乐曲定数谱面、地图、功能票、KALEIDXSCOPE 与参考表查询接口，以及玩家名片 SVG / PNG 与称号绶带 PNG 生成接口。",
      "",
      "### 统一响应格式",
      "",
      "所有 JSON 接口均使用统一包装格式：",
      "",
      "```json",
      '{ "ok": true, "data": ..., "meta"?: ... }',
      "```",
      "",
      "失败时返回：",
      "",
      "```json",
      '{ "ok": false, "error": { "code": "...", "message": "..." } }',
      "```",
      "",
      "### 跨域与鉴权",
      "",
      "- 支持跨域：所有接口返回 `Access-Control-Allow-Origin: *`。",
      "- 无需鉴权，公开访问。",
      "",
      "### 玩家名片 Badge Markdown 嵌入示例",
      "",
      "```markdown",
      "![舞萌DX 名片](https://maimaidx.app/api/card?name=Player&rating=15500&icon=1&plate=1&frame=0&title=1&class=25&dan=10&region=sdgb&style=1)",
      "```",
      "",
      "### 导入 Apifox / Postman",
      "",
      "可将本页的 OpenAPI 文档地址 `/api/openapi.json` 导入 Apifox 或 Postman 使用。",
    ].join("\n"),
  },
  servers: [
    { url: "https://maimaidx.app", description: "生产环境 (maimaidx.app)" },
    { url: "/", description: "当前站点（本地开发 / 预览环境）" },
  ],
  tags: [
    { name: "名片与称号", description: "玩家名片 SVG / PNG 与游戏原版称号绶带 PNG 生成" },
    { name: "基础信息", description: "API 索引、分区摘要与 Catalog V3 Manifest" },
    { name: "收藏品", description: "头像、姓名框、背景框、称号、旅行伙伴与搭档查询" },
    { name: "乐曲与谱面", description: "全曲库检索、筛选维度、乐曲详情与 .ma2 谱面文件下载" },
    { name: "物品与地图", description: "区域地图、功能票、KALEIDXSCOPE 万花筒与游戏参考表" },
  ],
  components: {
    parameters: {
      RegionQuery: {
        name: "region",
        in: "query",
        description: "数据分区：sdgb（国服，默认）或 sdga（国际服）",
        schema: { type: "string", enum: ["sdgb", "sdga"], default: "sdgb" },
      },
      PageQuery: {
        name: "page",
        in: "query",
        description: "页码，从 1 开始",
        schema: { type: "integer", minimum: 1, default: 1 },
      },
      CollectionKindPath: {
        name: "kind",
        in: "path",
        required: true,
        description: "收藏品类型",
        schema: {
          type: "string",
          enum: ["plate", "title", "icon", "chara", "partner", "frame"],
          example: "plate",
        },
      },
    },
    schemas: {
      OkEnvelope: {
        type: "object",
        properties: {
          ok: { type: "boolean", const: true },
          data: {},
          meta: { type: "object", additionalProperties: true },
        },
        required: ["ok", "data"],
      },
      ErrorEnvelope: {
        type: "object",
        properties: {
          ok: { type: "boolean", const: false },
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: {},
            },
            required: ["code", "message"],
          },
        },
        required: ["ok", "error"],
      },
    },
  },
  paths: {
    "/api/card": {
      get: {
        summary: "生成玩家名片（SVG / PNG）",
        description:
          "生成一张 1080×464 的玩家名片，支持 SVG 或 PNG，可直接作为 Markdown / HTML 图片外链使用。未指定或未找到的收藏品 ID 会自动回退到默认项。",
        tags: ["名片与称号"],
        parameters: [
          {
            name: "format",
            in: "query",
            description:
              "输出格式：svg（默认，矢量）或 png（1080×464，圆角外透明，适合下载或发到不支持 SVG 的平台）",
            schema: { type: "string", enum: ["svg", "png"], default: "svg" },
            example: "png",
          },
          {
            name: "name",
            in: "query",
            description: "玩家昵称，默认 Player，最长 20 字符（全角字符会按游戏规则规范化）",
            schema: { type: "string", default: "Player" },
            example: "IcyBlue",
          },
          {
            name: "rating",
            in: "query",
            description:
              "DX Rating 数值，0–99999，默认 0（同时决定 Rating 底板档位与五位数字）",
            schema: { type: "integer", minimum: 0, maximum: 99999, default: 0 },
            example: 16586,
          },
          {
            name: "icon",
            in: "query",
            description: "头像收藏品 ID，默认 1",
            schema: { type: "integer", default: 1 },
            example: 1,
          },
          {
            name: "plate",
            in: "query",
            description: "姓名框收藏品 ID，默认 1；别名 nameplate",
            schema: { type: "integer", default: 1 },
            example: 1,
          },
          {
            name: "frame",
            in: "query",
            description:
              "背景框收藏品 ID，默认 1；0 或 1 使用游戏原版动态默认背景；别名背景框 ID",
            schema: { type: "integer", default: 1 },
            example: 0,
          },
          {
            name: "title",
            in: "query",
            description:
              "称号收藏品 ID，默认 1；称号文字使用游戏原版 TMP SDF 渲染，绶带取自游戏贴图；别名 trophy",
            schema: { type: "integer", default: 1 },
            example: 1,
          },
          {
            name: "class",
            in: "query",
            description: `CLASS 等级 0–25，可选；不传则不显示；0–25 依次对应：${CLASS_LABELS.join("、")}`,
            schema: { type: "integer", minimum: 0, maximum: 25 },
            example: 25,
          },
          {
            name: "dan",
            in: "query",
            description: `段位认定 0–23，可选；不传则不显示；别名 course；0–23 依次对应：${DAN_LABELS.join("、")}（0 在国际服样式下为初心者）`,
            schema: { type: "integer", minimum: 0, maximum: 23 },
            example: 10,
          },
          regionParam,
          {
            name: "style",
            in: "query",
            description:
              "素材样式：1（国际服，默认，含 16000+ 虹极与星级 Rating 框及国际服阶级/段位素材）或 2（国服）；别名 样式",
            schema: { type: "string", enum: ["1", "2"], default: "1" },
            example: "1",
          },
        ],
        responses: {
          "200": {
            description: "玩家名片图像",
            content: {
              "image/svg+xml": {
                schema: { type: "string" },
              },
              "image/png": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
          "400": errorResponse("format 仅支持 svg 或 png"),
        },
      },
    },
    "/api/title": {
      get: {
        summary: "生成称号绶带 PNG",
        description:
          "生成游戏原版称号绶带 PNG。可通过 id 查询称号收藏品名称与稀有度，或直接传入 name 与 rarity。",
        tags: ["名片与称号"],
        parameters: [
          {
            name: "id",
            in: "query",
            description: "称号收藏品 ID，可选；提供时优先使用该称号的名称与稀有度",
            schema: { type: "integer" },
            example: 1,
          },
          {
            name: "name",
            in: "query",
            description: "称号文字，默认 新人出道",
            schema: { type: "string", default: "新人出道" },
            example: "新人出道",
          },
          {
            name: "rarity",
            in: "query",
            description: "称号稀有度（决定绶带配色）",
            schema: {
              type: "string",
              enum: ["normal", "bronze", "silver", "gold", "rainbow"],
              default: "normal",
            },
            example: "rainbow",
          },
          regionParam,
        ],
        responses: {
          "200": {
            description: "称号绶带 PNG 图像",
            content: {
              "image/png": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
        },
      },
    },
    "/api/v1": {
      get: {
        summary: "API 索引",
        description: "返回 API 元信息、可用分区、收藏品类型与全部端点列表。",
        tags: ["基础信息"],
        parameters: [],
        responses: {
          "200": okResponse("API 索引信息"),
        },
      },
    },
    "/api/v1/regions": {
      get: {
        summary: "分区摘要与模块计数",
        description: "返回国服 / 国际服各分区的 revision、生成时间、模块计数与数据来源。",
        tags: ["基础信息"],
        parameters: [],
        responses: {
          "200": okResponse("分区摘要列表"),
        },
      },
    },
    "/api/v1/manifest": {
      get: {
        summary: "Catalog V3 Manifest",
        description: "返回指定分区的 Catalog V3 manifest 摘要信息。",
        tags: ["基础信息"],
        parameters: [regionParam],
        responses: {
          "200": okResponse("Catalog V3 manifest"),
        },
      },
    },
    "/api/v1/collections": {
      get: {
        summary: "收藏品查询（汇总或按 kind 列表）",
        description:
          "不传 kind 时返回各收藏品类型的汇总；传入 kind 时等同 /api/v1/collections/{kind}。",
        tags: ["收藏品"],
        parameters: [
          regionParam,
          {
            name: "kind",
            in: "query",
            description: "收藏品类型，可选；不传时返回类型汇总",
            schema: { type: "string", enum: collectionKindValues },
            example: "all",
          },
          ...collectionQueryParams,
        ],
        responses: {
          "200": okResponse("收藏品类型汇总或收藏品列表"),
          "400": errorResponse("未知的收藏品类型"),
        },
      },
    },
    "/api/v1/collections/{kind}": {
      get: {
        summary: "按类型查询收藏品列表",
        description: "查询指定收藏品类型的列表，支持关键词、分类、排序与分页。",
        tags: ["收藏品"],
        parameters: [
          {
            name: "kind",
            in: "path",
            required: true,
            description: "收藏品类型",
            schema: { type: "string", enum: collectionKindValues },
            example: "plate",
          },
          regionParam,
          ...collectionQueryParams,
        ],
        responses: {
          "200": okResponse("收藏品列表"),
          "400": errorResponse("未知的收藏品类型"),
        },
      },
    },
    "/api/v1/collections/{kind}/{id}": {
      get: {
        summary: "收藏品详情",
        description: "返回单个收藏品的详情（含 detail 与稀有度）。",
        tags: ["收藏品"],
        parameters: [
          { $ref: "#/components/parameters/CollectionKindPath" },
          {
            name: "id",
            in: "path",
            required: true,
            description: "收藏品 ID",
            schema: { type: "integer" },
            example: 1,
          },
          regionParam,
        ],
        responses: {
          "200": okResponse("收藏品详情"),
          "400": errorResponse("未知的收藏品类型或非法 ID"),
          "404": errorResponse("未找到该收藏品"),
        },
      },
    },
    "/api/v1/music": {
      get: {
        summary: "乐曲搜索与筛选",
        description:
          "全曲库检索，支持关键词与多维度筛选（同谱面条件联合生效），可按定数、BPM 等排序。",
        tags: ["乐曲与谱面"],
        parameters: [
          regionParam,
          {
            name: "q",
            in: "query",
            description: "关键词（乐曲名 / 别名等，不区分大小写、全半角与平假名/片假名）",
            schema: { type: "string" },
            example: "PANDORA",
          },
          {
            name: "type",
            in: "query",
            description: "乐曲类型，逗号分隔：standard,dx,utage",
            schema: { type: "string" },
            example: "standard,dx",
          },
          {
            name: "difficulty",
            in: "query",
            description: "难度 ID，逗号分隔：0(BASIC) / 1(ADVANCED) / 2(EXPERT) / 3(MASTER) / 4(Re:MASTER) / 10(宴)",
            schema: { type: "string" },
            example: "3,4",
          },
          {
            name: "level",
            in: "query",
            description: "定级文本，逗号分隔，例如 13+,14,14+",
            schema: { type: "string" },
            example: "13+,14,14+",
          },
          {
            name: "minConstant",
            in: "query",
            description: "最低谱面定数",
            schema: { type: "number" },
            example: 13,
          },
          {
            name: "maxConstant",
            in: "query",
            description: "最高谱面定数",
            schema: { type: "number" },
            example: 14.9,
          },
          {
            name: "version",
            in: "query",
            description: "版本 ID，逗号分隔，例如 25000",
            schema: { type: "string" },
            example: "25000",
          },
          {
            name: "versionScope",
            in: "query",
            description: "版本筛选范围：chart（谱面版本，默认）或 song（乐曲版本）",
            schema: { type: "string", enum: ["chart", "song"], default: "chart" },
            example: "chart",
          },
          {
            name: "genre",
            in: "query",
            description: "乐曲分类，逗号分隔",
            schema: { type: "string" },
            example: "流行&动漫",
          },
          {
            name: "sort",
            in: "query",
            description:
              "排序方式：relevance（相关度，默认）、musicId（乐曲 ID）、title（曲名）、constant（最高定数降序）、version（版本降序）",
            schema: {
              type: "string",
              enum: ["relevance", "musicId", "title", "constant", "version"],
              default: "relevance",
            },
            example: "relevance",
          },
          pageParam,
          {
            name: "pageSize",
            in: "query",
            description: "每页数量，最大 200",
            schema: { type: "integer", minimum: 1, maximum: 200, default: 24 },
            example: 24,
          },
          {
            name: "includeDisabled",
            in: "query",
            description: "是否包含已禁用乐曲，默认 false",
            schema: { type: "boolean", default: false },
            example: false,
          },
        ],
        responses: {
          "200": okResponse("乐曲与谱面列表"),
        },
      },
    },
    "/api/v1/music/facets": {
      get: {
        summary: "乐曲筛选维度",
        description: "返回可用筛选维度（类型、难度、定级、版本、分类及其数量）。",
        tags: ["乐曲与谱面"],
        parameters: [regionParam],
        responses: {
          "200": okResponse("筛选维度数据"),
        },
      },
    },
    "/api/v1/music/{id}": {
      get: {
        summary: "乐曲详情",
        description: "返回乐曲详情（别名、谱面、物量、时长、定数等）。",
        tags: ["乐曲与谱面"],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "乐曲 ID",
            schema: { type: "integer" },
            example: 834,
          },
          regionParam,
        ],
        responses: {
          "200": okResponse("乐曲详情"),
          "400": errorResponse("乐曲 id 必须是整数"),
          "404": errorResponse("未找到该乐曲"),
        },
      },
    },
    "/api/v1/chart-file": {
      get: {
        summary: "下载 .ma2 谱面文件",
        description: "下载指定分区下路径合法的 .ma2 谱面文件。",
        tags: ["乐曲与谱面"],
        parameters: [
          {
            name: "region",
            in: "query",
            required: true,
            description: "数据分区：sdgb（国服）或 sdga（国际服）",
            schema: { type: "string", enum: ["sdgb", "sdga"] },
            example: "sdgb",
          },
          {
            name: "path",
            in: "query",
            required: true,
            description:
              "谱面文件路径，必须以 v3/regions/{region}/ma2/ 开头并以 .ma2 结尾，例如 v3/regions/sdgb/ma2/000834_03.ma2",
            schema: { type: "string" },
            example: "v3/regions/sdgb/ma2/000834_03.ma2",
          },
        ],
        responses: {
          "200": {
            description: ".ma2 谱面二进制文件",
            content: {
              "application/octet-stream": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
          "400": errorResponse("无效的区服或谱面路径"),
          "502": errorResponse("上游返回错误"),
        },
      },
    },
    "/api/v1/items": {
      get: {
        summary: "物品与参考表数量汇总",
        description: "返回地图、功能票、KALEIDXSCOPE 与参考表的数量汇总。",
        tags: ["物品与地图"],
        parameters: [regionParam],
        responses: {
          "200": okResponse("物品数量汇总"),
        },
      },
    },
    "/api/v1/items/maps": {
      get: {
        summary: "全部区域地图",
        description: "返回全部区域地图；lite=1 / true 时仅返回轻量摘要字段。",
        tags: ["物品与地图"],
        parameters: [
          regionParam,
          {
            name: "lite",
            in: "query",
            description: "是否返回轻量摘要（1 / true 返回轻量字段）",
            schema: { type: "boolean", default: false },
            example: true,
          },
        ],
        responses: {
          "200": okResponse("地图列表"),
        },
      },
    },
    "/api/v1/items/maps/{id}": {
      get: {
        summary: "地图详情",
        description: "返回单个地图详情（含奖励曲标题解析与图片地址）。",
        tags: ["物品与地图"],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "地图 ID",
            schema: { type: "integer" },
            example: 1,
          },
          regionParam,
        ],
        responses: {
          "200": okResponse("地图详情"),
          "400": errorResponse("地图 id 必须是整数"),
          "404": errorResponse("未找到该地图"),
        },
      },
    },
    "/api/v1/items/tickets": {
      get: {
        summary: "全部功能票",
        description: "返回全部功能票及其图片地址。",
        tags: ["物品与地图"],
        parameters: [regionParam],
        responses: {
          "200": okResponse("功能票列表"),
        },
      },
    },
    "/api/v1/items/kaleidx": {
      get: {
        summary: "KALEIDXSCOPE 全部门",
        description: "返回 KALEIDXSCOPE 万花筒全部门数据。",
        tags: ["物品与地图"],
        parameters: [regionParam],
        responses: {
          "200": okResponse("KALEIDXSCOPE 门列表"),
        },
      },
    },
    "/api/v1/items/kaleidx/{id}": {
      get: {
        summary: "KALEIDXSCOPE 门详情",
        description: "返回单个 KALEIDXSCOPE 门的详情。",
        tags: ["物品与地图"],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "门 ID",
            schema: { type: "integer" },
            example: 1,
          },
          regionParam,
        ],
        responses: {
          "200": okResponse("KALEIDXSCOPE 门详情"),
          "400": errorResponse("门 id 必须是整数"),
          "404": errorResponse("未找到该门"),
        },
      },
    },
    "/api/v1/items/ref/{table}": {
      get: {
        summary: "游戏参考表",
        description:
          "返回指定参考表：loginBonus（签到奖励）、closeness（亲密度奖励）或 class（阶级表）。",
        tags: ["物品与地图"],
        parameters: [
          {
            name: "table",
            in: "path",
            required: true,
            description: "参考表名称",
            schema: { type: "string", enum: ["loginBonus", "closeness", "class"] },
            example: "class",
          },
          regionParam,
        ],
        responses: {
          "200": okResponse("参考表数据"),
          "400": errorResponse("未知的参考表"),
        },
      },
    },
  },
} as const;
