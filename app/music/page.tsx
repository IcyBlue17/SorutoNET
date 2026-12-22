import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { Suspense } from "react";

import { MusicBrowser, MusicBrowserSkeleton } from "@/components/music-browser";
import {
  getMusicCatalog,
  musicFacets,
  queryMusicCatalog,
} from "@/lib/catalog/music";
import type { MusicFacets, MusicListResult } from "@/lib/catalog/music";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import {
  musicApiPath,
  musicFiltersFromSearchParams,
  musicPageFromSearchParams,
  musicQueryFromSearchParams,
} from "@/lib/music-query";
import { spText } from "@/lib/params";
import { buildApiPath, searchParamsRecordToUrlSearchParams } from "@/lib/query";
import type { CatalogInitial } from "@/lib/query";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 乐曲查询",
  description:
    "舞萌DX（maimai DX）国服与国际服全曲库检索：按定数、等级、难度、版本、分类与别名查询乐曲谱面、物量、BPM 与曲绘。",
  path: "/music",
});

export default function MusicPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<MusicBrowserSkeleton />}>
      <MusicBrowserLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function MusicBrowserLoader({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const params = searchParamsRecordToUrlSearchParams(sp);
  const region = await resolveServerRegion(spText(sp, "region"));
  const filters = musicFiltersFromSearchParams(params);
  const page = musicPageFromSearchParams(params);
  const apiPath = musicApiPath(region, filters, page);
  const facetsPath = buildApiPath("/api/v1/music/facets", { region });

  let initialFacets: CatalogInitial<MusicFacets> | undefined;
  let initialResult: CatalogInitial<MusicListResult> | undefined;
  try {
    const catalog = await getMusicCatalog(region);
    initialFacets = { path: facetsPath, data: musicFacets(catalog) };
    initialResult = {
      path: apiPath,
      data: queryMusicCatalog(catalog, musicQueryFromSearchParams(params)),
    };
  } catch {
    initialFacets = undefined;
    initialResult = undefined;
  }

  return (
    <MusicBrowser
      initialRegion={region}
      initialFacets={initialFacets}
      initialResult={initialResult}
    />
  );
}
