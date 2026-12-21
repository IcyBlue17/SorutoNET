import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemsBrowser, ItemsBrowserSkeleton } from "@/components/items/items-browser";

export const metadata: Metadata = {
  title: "KALEIDXSCOPE",
};

export default function KaleidxPage() {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsBrowser initialTab="kaleidx" />
    </Suspense>
  );
}
