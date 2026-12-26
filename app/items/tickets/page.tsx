import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { Suspense } from "react";

import { ItemsBrowserSkeleton } from "@/components/items/items-browser";
import { ItemsPageContent } from "@/components/items/items-page";
import type { SearchParamsRecord } from "@/lib/params";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 功能票查询",
  description:
    "舞萌DX（maimai DX）全功能票列表，查看倍速票、旅行伙伴倍率票等道具效果与说明。",
  path: "/items/tickets",
});

export default function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsPageContent searchParams={searchParams} initialTab="tickets" />
    </Suspense>
  );
}
