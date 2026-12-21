import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemsBrowser, ItemsBrowserSkeleton } from "@/components/items/items-browser";

export const metadata: Metadata = {
  title: "功能票",
};

export default function TicketsPage() {
  return (
    <Suspense fallback={<ItemsBrowserSkeleton />}>
      <ItemsBrowser initialTab="tickets" />
    </Suspense>
  );
}
