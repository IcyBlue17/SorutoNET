import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemsBrowser, ItemsBrowserSkeleton } from "@/components/items/items-browser";

export const metadata: Metadata = {
  title: "地图",
};

export default function MapsPage() {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsBrowser initialTab="maps" />
    </Suspense>
  );
}
