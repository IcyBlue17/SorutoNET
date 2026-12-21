import { Suspense } from "react";

import { CollectionBrowser, CollectionBrowserSkeleton } from "@/components/collection-browser";

export default function HomePage() {
  return (
    <Suspense fallback={<CollectionBrowserSkeleton />}>
      <CollectionBrowser />
    </Suspense>
  );
}
