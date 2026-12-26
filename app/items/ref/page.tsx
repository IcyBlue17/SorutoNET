import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { Suspense } from "react";

import { ItemsBrowserSkeleton } from "@/components/items/items-browser";
import { ItemsPageContent } from "@/components/items/items-page";
import type { SearchParamsRecord } from "@/lib/params";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 参考表",
  description:
    "舞萌DX（maimai DX）游戏参考数据表：登录奖励、搭档亲密度等级与友人对战阶级对照表。",
  path: "/items/ref",
});

export default function RefPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsPageContent searchParams={searchParams} initialTab="loginBonus" />
    </Suspense>
  );
}
