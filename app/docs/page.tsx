import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "API",
};

const endpoints = [
  {
    method: "GET",
    path: "/api/card",
    description: "玩家名片 SVG 预览图（name / rating / icon / plate / frame / title / class / dan / region）",
    params: ["name", "rating", "icon", "plate", "frame", "title", "class", "dan", "region"],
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
