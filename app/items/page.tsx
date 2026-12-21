import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemsBrowser, ItemsBrowserSkeleton } from "@/components/items/items-browser";

export const metadata: Metadata = {
  title: "物品查询",
};

export default function ItemsPage() {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsBrowser />
    </Suspense>
  );
}
