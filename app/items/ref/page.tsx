import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemsBrowser, ItemsBrowserSkeleton } from "@/components/items/items-browser";

export const metadata: Metadata = {
  title: "参考表",
};

export default function RefPage() {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsBrowser initialTab="loginBonus" />
    </Suspense>
  );
}
