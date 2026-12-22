import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { Toaster } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { COLLECTION_KINDS } from "@/lib/catalog/kinds";
import { REF_TABLES } from "@/lib/catalog/items";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 开放 API 与名片 Badge 文档",
  description:
    "SorutoNET 舞萌DX（maimai DX）公开 REST API 文档与玩家名片 SVG Badge、称号绶带生成接口使用说明。",
  path: "/docs",
});

const endpoints = [
  {
    method: "GET",
    path: "/api/card",
    description: "玩家名片 Badge SVG 生成（玩家资料 / 收藏品 ID / 分区）",
    params: ["name", "rating", "icon", "plate", "frame", "title", "class", "dan", "region", "style"],
  },
  {
    method: "GET",
    path: "/api/title",
    description: "游戏原版称号绶带 PNG（称号名 / 稀有度 / 分区，或直接传称号 ID）",
    params: ["name", "rarity", "id", "region"],
  },
  {
    method: "GET",
    path: "/api/v1",
    description: "API 索引与端点列表",
    params: [],
  },
  {
    method: "GET",
    path: "/api/v1/regions",
    description: "国服 / 国际服分区摘要与模块计数",
    params: [],
  },
  {
    method: "GET",
    path: "/api/v1/manifest",
    description: "指定分区的 Catalog V3 manifest",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/collections",
    description: "收藏品类型汇总；带 kind 时等同 /collections/{kind}",
    params: ["region", "kind", "q", "genre", "sort", "page", "pageSize", "includePseudo"],
  },
  {
    method: "GET",
    path: "/api/v1/collections/{kind}",
    description: "某个收藏品类型的列表查询",
    params: ["region", "q", "genre", "sort", "page", "pageSize", "includePseudo"],
  },
  {
    method: "GET",
    path: "/api/v1/collections/{kind}/{id}",
    description: "单个收藏品详情（含 detail 与稀有度）",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/music",
    description: "乐曲搜索与筛选（同谱面条件联合生效）",
    params: [
      "region",
      "q",
      "type",
      "difficulty",
      "level",
      "minConstant",
      "maxConstant",
      "version",
      "versionScope",
      "genre",
      "sort",
      "page",
      "pageSize",
      "includeDisabled",
    ],
  },
  {
    method: "GET",
    path: "/api/v1/music/{musicId}",
    description: "乐曲详情（别名、谱面、物量、时长、定数）",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items",
    description: "物品与参考表数量汇总",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items/maps",
    description: "全部地图（区域）",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items/maps/{id}",
    description: "地图详情（含奖励曲标题解析）",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items/tickets",
    description: "全部功能票",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items/kaleidx",
    description: "KALEIDXSCOPE 全部门",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items/kaleidx/{id}",
    description: "单个门详情",
    params: ["region"],
  },
  {
    method: "GET",
    path: "/api/v1/items/ref/{table}",
    description: "参考表（loginBonus / closeness / class）",
    params: ["region"],
  },
];

const CARD_BADGE_BASE = "https://maimaidx.app/api/card";
const CARD_BADGE_EXAMPLE =
  `${CARD_BADGE_BASE}?name=Player&rating=15500&icon=1&plate=1&frame=0&title=1&class=25&dan=10&region=sdgb&style=1`;
const CARD_BADGE_MARKDOWN = `![舞萌DX 名片](${CARD_BADGE_EXAMPLE})`;

const CARD_BADGE_PARAMS: ReadonlyArray<[string, string]> = [
  ["name", "玩家昵称，默认 Player，最长 20 字符（全角字符会按游戏规则规范化）"],
  ["rating", "DX Rating 数值，0–99999，默认 0（同时决定 Rating 底板档位与五位数字）"],
  ["icon", "头像收藏品 ID，默认 1"],
  ["plate", "姓名框收藏品 ID，默认 1；别名 nameplate"],
  ["frame", "背景框收藏品 ID，默认 1；0 或 1 使用游戏原版动态默认背景；别名背景框 ID"],
  ["title", "称号收藏品 ID，默认 1；称号文字使用游戏原版 TMP SDF 渲染，绶带取自游戏贴图；别名 trophy"],
  ["class", "CLASS 等级 0–25，可选；不传则不显示"],
  ["dan", "段位认定 0–23，可选；不传则不显示；别名 course"],
  ["region", "分区：sdgb（国服，默认）或 sdga（国际服）"],
  ["style", "素材样式：1（国际服，默认，含 16000+ 虹极与星级 Rating 框及国际服阶级/段位素材）或 2（国服）；别名 样式"],
];

export default function DocsPage() {
  return (
    <>
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">API</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            region=sdgb（国服）| sdga（国际服）
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>方法</TableHead>
                <TableHead>路径</TableHead>
                <TableHead>说明</TableHead>
                <TableHead>查询参数</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {endpoints.map((endpoint) => (
                <TableRow key={endpoint.path}>
                  <TableCell>
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-900">
                      {endpoint.method}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {endpoint.path.includes("{") ? (
                      endpoint.path
                    ) : (
                      <Link
                        href={endpoint.path}
                        target="_blank"
                        className="hover:text-neutral-900 hover:underline"
                      >
                        {endpoint.path}
                      </Link>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{endpoint.description}</TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {endpoint.params.length > 0 ? endpoint.params.join(", ") : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <CopyButton value={endpoint.path} variant="ghost" size="icon-xs" />
                      {!endpoint.path.includes("{") ? (
                        <Link
                          href={endpoint.path}
                          target="_blank"
                          className="inline-flex items-center text-muted-foreground hover:text-neutral-900"
                          title="打开 JSON"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">玩家名片 Badge 生成</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {"GET /api/card 生成一张 1080×464 的 SVG 玩家名片，可直接作为 Markdown / HTML 图片外链使用。"}
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">示例链接</div>
            <div className="flex items-start gap-2 rounded-xl bg-neutral-100 px-3 py-2">
              <code className="min-w-0 flex-1 font-mono text-xs break-all text-neutral-900">
                {CARD_BADGE_EXAMPLE}
              </code>
              <CopyButton value={CARD_BADGE_EXAMPLE} variant="ghost" size="icon-xs" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Markdown 嵌入</div>
            <div className="flex items-start gap-2 rounded-xl bg-neutral-100 px-3 py-2">
              <code className="min-w-0 flex-1 font-mono text-xs break-all text-neutral-900">
                {CARD_BADGE_MARKDOWN}
              </code>
              <CopyButton value={CARD_BADGE_MARKDOWN} variant="ghost" size="icon-xs" />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>参数</TableHead>
                  <TableHead>说明</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {CARD_BADGE_PARAMS.map(([name, description]) => (
                  <TableRow key={name}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{name}</TableCell>
                    <TableCell className="text-sm">{description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <p className="text-xs text-muted-foreground">
            {"响应类型为 image/svg+xml，缓存策略 public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800。未指定或未找到的收藏品 ID 会自动回退到默认项。"}
          </p>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-white p-4">
            <h2 className="text-sm font-semibold">收藏品 kind</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              {Object.entries(COLLECTION_KINDS).map(([kind, config]) => (
                <div key={kind}>
                  <div className="font-mono text-xs text-neutral-900">{kind}</div>
                  <div className="text-muted-foreground">{config.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-4">
            <h2 className="text-sm font-semibold">参考表 table</h2>
            <div className="mt-3 space-y-2 text-sm">
              {Object.entries(REF_TABLES).map(([name, config]) => (
                <div key={name} className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-neutral-900">{name}</span>
                  <span className="text-muted-foreground">{config.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <Toaster position="bottom-right" />
    </>
  );
}
