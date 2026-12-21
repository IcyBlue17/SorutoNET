import type { Metadata } from "next";
import { Suspense } from "react";

import { CollectionBrowser, CollectionBrowserSkeleton } from "@/components/collection-browser";

export const metadata: Metadata = {
  title: "收藏品查询",
};

export default function HomePage() {
  return (
    <Suspense fallback={<CollectionBrowserSkeleton />}>
      <CollectionBrowser />
    </Suspense>
  );
}
