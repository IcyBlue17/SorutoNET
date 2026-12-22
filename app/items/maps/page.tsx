import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { Suspense } from "react";

import { ItemsBrowser, ItemsBrowserSkeleton } from "@/components/items/items-browser";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 地图查询",
  description:
    "舞萌DX（maimai DX）国服与国际服全区域地图列表，查看地图距离、奖励曲目、旅行伙伴与解锁条件。",
  path: "/items/maps",
});

export default function MapsPage() {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsBrowser initialTab="maps" />
    </Suspense>
  );
}
