import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { Suspense } from "react";

import { ItemsBrowserSkeleton } from "@/components/items/items-browser";
import { ItemsPageContent } from "@/components/items/items-page";
import type { SearchParamsRecord } from "@/lib/params";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 物品与地图查询",
  description:
    "舞萌DX（maimai DX）游戏内物品总览：区域地图、功能票、KALEIDXSCOPE 万花筒门、登录奖励、亲密度与友人对战阶级参考表。",
  path: "/items",
});

export default function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsPageContent searchParams={searchParams} initialTab="maps" />
    </Suspense>
  );
}
