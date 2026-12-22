import type { Metadata } from "next";
import { Suspense } from "react";

import { buildPageMetadata, SITE_DEFAULT_TITLE } from "@/lib/seo";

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

export const metadata: Metadata = buildPageMetadata({
  title: SITE_DEFAULT_TITLE,
  absoluteTitle: true,
  description:
    "舞萌DX（maimai DX）国服与国际服全量收藏品在线查询：头像、姓名框、背景框、称号、旅行伙伴与搭档，支持关键词搜索、分类筛选与高清预览。",
  path: "/",
});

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
