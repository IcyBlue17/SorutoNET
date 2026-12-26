import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { Suspense } from "react";

import { ItemsBrowserSkeleton } from "@/components/items/items-browser";
import { ItemsPageContent } from "@/components/items/items-page";
import type { SearchParamsRecord } from "@/lib/params";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX KALEIDXSCOPE 查询",
  description:
    "舞萌DX（maimai DX）KALEIDXSCOPE 万花筒模式各门开启条件、钥匙获取方式与关联乐曲一览。",
  path: "/items/kaleidx",
});

export default function KaleidxPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsPageContent searchParams={searchParams} initialTab="kaleidx" />
    </Suspense>
  );
}
