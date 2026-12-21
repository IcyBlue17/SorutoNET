import type { Metadata } from "next";
import { Suspense } from "react";

import { CollectionBrowser, CollectionBrowserSkeleton } from "@/components/collection-browser";
import { listCollectibles, queryAllCollections } from "@/lib/catalog/collections";
import type { CollectionListResult } from "@/lib/catalog/collections";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import {
  collectionApiPath,
  collectionQueryOptions,
  collectionQueryStateFromSearchParams,
} from "@/lib/collection-query";
import { spText } from "@/lib/params";
import { searchParamsRecordToUrlSearchParams } from "@/lib/query";
import type { CatalogInitial } from "@/lib/query";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = {
  title: "收藏品查询",
};

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<CollectionBrowserSkeleton />}>
      <CollectionBrowserLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionBrowserLoader({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const params = searchParamsRecordToUrlSearchParams(sp);
  const region = await resolveServerRegion(spText(sp, "region"));
  const state = collectionQueryStateFromSearchParams(params);

  let initialData: CatalogInitial<CollectionListResult> | undefined;
  try {
    const options = collectionQueryOptions(state.kind, state);
    const data =
      state.kind === "all"
        ? await queryAllCollections(region, options)
        : await listCollectibles(region, state.kind, options);
    initialData = { path: collectionApiPath(region, state), data };
  } catch {
    initialData = undefined;
  }

  return <CollectionBrowser initialRegion={region} initialData={initialData} />;
}
