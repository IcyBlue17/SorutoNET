"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Headphones } from "lucide-react";

import { CatalogImage } from "@/components/catalog-image";
import { DetailModal } from "@/components/detail-modal";
import { LoadError } from "@/components/load-error";
import { MusicDetailView } from "@/components/music-detail-view";
import { MusicFilters } from "@/components/music-filters";
import { Pagination } from "@/components/pagination";
import { DifficultyBadge, MusicTypeBadge, TagBadge } from "@/components/badges";
import { prefetchCatalog, useCatalog } from "@/lib/client/catalog-cache";
import { prefersReducedMotion } from "@/lib/client/motion";
import {
  musicApiPath,
  musicFiltersFromSearchParams,
  musicPageFromSearchParams,
  type MusicFilterValues,
} from "@/lib/music-query";
import { useRegion, useRegionIntent } from "@/lib/client/region-store";
import { useReveal } from "@/lib/client/use-reveal";
import { withRegionParam } from "@/lib/client/url";
import { regionHref, regionLabel } from "@/lib/catalog/regions";
import type { MusicFacets, MusicListResult } from "@/lib/catalog/music";
import { buildApiPath, type CatalogInitial } from "@/lib/query";
import type { RegionId, SongDetail } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function MusicBrowser({
  initialRegion,
  initialFacets,
  initialResult,
}: {
  initialRegion?: RegionId;
  initialFacets?: CatalogInitial<MusicFacets>;
  initialResult?: CatalogInitial<MusicListResult>;
}) {
  const searchParams = useSearchParams();
  const region = useRegion(initialRegion);

  const [filters, setFilters] = useState<MusicFilterValues>(() =>
    musicFiltersFromSearchParams(searchParams),
  );
  const [page, setPage] = useState(() => musicPageFromSearchParams(searchParams));
  const [selected, setSelected] = useState<SongDetail | null>(null);

  const facetsPath = buildApiPath("/api/v1/music/facets", { region });
  const {
    data: facets,
    error: facetsError,
    retry: retryFacets,
  } = useCatalog<MusicFacets>(facetsPath, initialFacets);

  const apiPath = musicApiPath(region, filters, page);
  const { data: result, loading, error, retry } = useCatalog<MusicListResult>(
    apiPath,
    initialResult,
  );

  useRegionIntent((next) => {
    prefetchCatalog(buildApiPath("/api/v1/music/facets", { region: next }));
    prefetchCatalog(withRegionParam(apiPath, next));
  });

  const listRef = useRef<HTMLDivElement>(null);
  useReveal(
    listRef,
    result ? `${apiPath}:${result.items.length}` : "empty",
    Boolean(initialResult),
  );

  const hasFilters = Boolean(
    filters.q ||
      filters.type ||
      filters.difficulty ||
      filters.level ||
      filters.version ||
      filters.genre ||
      filters.minConstant ||
      filters.maxConstant,
  );

  function applyFilters(patch: Partial<MusicFilterValues>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    setPage(1);
    prefetchCatalog(musicApiPath(region, next, 1));
  }

  function goToPage(nextPage: number) {
    setPage(nextPage);
    prefetchCatalog(musicApiPath(region, filters, nextPage));
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">乐曲查询</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {regionLabel(region)}
          {result
            ? ` · ${
                hasFilters
                  ? `找到 ${result.total.toLocaleString("zh-CN")} 首`
                  : `共 ${result.total.toLocaleString("zh-CN")} 首`
              }`
            : " · 加载中…"}
        </p>
      </div>

      {facets ? (
        <MusicFilters facets={facets} values={filters} onChange={applyFilters} />
      ) : facetsError ? (
        <LoadError message={facetsError} onRetry={retryFacets} />
      ) : (
        <div className="space-y-4">
          <div className="mx-auto h-12 w-full max-w-xl animate-pulse rounded-2xl bg-neutral-100" />
          <div className="h-[398px] animate-pulse rounded-2xl border border-border bg-neutral-50 sm:h-[288px] lg:h-[222px] xl:h-[198px]" />
        </div>
      )}

      {error ? (
        <LoadError message={error} onRetry={retry} />
      ) : !result ? (
        loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex gap-4 rounded-2xl border border-neutral-200/80 bg-white p-3"
              >
                <div className="size-24 shrink-0 animate-pulse rounded-xl bg-neutral-100" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-neutral-100" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-neutral-100" />
                  <div className="h-5 w-2/3 animate-pulse rounded bg-neutral-100" />
                </div>
              </div>
            ))}
          </div>
        ) : null
      ) : result.items.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          没有找到符合条件的乐曲，试试放宽筛选条件。
        </p>
      ) : (
        <div ref={listRef} className="space-y-3">
          {result.items.map((song, index) => (
            <button
              key={song.musicId}
              type="button"
              data-reveal
              onClick={() => setSelected(song)}
              className="block w-full text-left"
            >
              <div className="rounded-2xl border border-neutral-200/80 bg-white p-3 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:border-neutral-400">
                <div className="flex gap-4">
                  <div className="relative block size-24 shrink-0 overflow-hidden rounded-lg sm:size-28">
                    <CatalogImage
                      src={song.jacketUrl}
                      alt={song.title}
                      loading={index < 4 ? "eager" : "lazy"}
                      sizes="112px"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="line-clamp-1 text-base font-semibold">{song.title}</div>
                        <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                          {song.artist || "—"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <MusicTypeBadge type={song.type} />
                        {song.versionTitle ? <TagBadge>{song.versionTitle}</TagBadge> : null}
                        {song.genre ? <TagBadge>{song.genre}</TagBadge> : null}
                        {song.audioUrl ? (
                          <span title="有试听音频" className="text-muted-foreground">
                            <Headphones className="size-3.5" />
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {song.aliases.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span>别名</span>
                        {(song.matchedAlias ? [song.matchedAlias] : song.aliases.slice(0, 4)).map(
                          (alias) => (
                            <span
                              key={alias}
                              className="rounded-md border border-border bg-neutral-50 px-1.5 py-0.5 text-foreground/80"
                            >
                              {alias}
                            </span>
                          ),
                        )}
                        {!song.matchedAlias && song.aliases.length > 4 ? (
                          <span>+{song.aliases.length - 4}</span>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap gap-1.5">
                      {song.charts.map((chart) => (
                        <DifficultyBadge
                          key={chart.difficulty}
                          difficulty={chart.difficulty}
                          level={chart.level}
                          constant={chart.levelValue ?? chart.constant ?? null}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {result ? (
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          onPageChange={goToPage}
          prefetchPage={(nextPage) => prefetchCatalog(musicApiPath(region, filters, nextPage))}
        />
      ) : null}

      {selected ? (
        <DetailModal
          key={`${region}-${selected.musicId}`}
          className="max-w-4xl"
          label="乐曲详情"
          href={regionHref(`/music/${selected.musicId}`, region)}
          onClose={() => setSelected(null)}
        >
          <MusicDetailView song={selected} region={region} />
        </DetailModal>
      ) : null}
    </div>
  );
}

export function MusicBrowserSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">乐曲查询</h1>
        <div className="mx-auto mt-2 h-4 w-28 animate-pulse rounded bg-neutral-100" />
      </div>
      <div className="mx-auto h-12 w-full max-w-xl animate-pulse rounded-2xl bg-neutral-100" />
      <div className="h-[398px] animate-pulse rounded-2xl border border-border bg-neutral-50 sm:h-[288px] lg:h-[222px] xl:h-[198px]" />
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex gap-4 rounded-2xl border border-neutral-200/80 bg-white p-3"
          >
            <div className={cn("size-24 shrink-0 animate-pulse rounded-xl bg-neutral-100")} />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-1/3 animate-pulse rounded bg-neutral-100" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-neutral-100" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-neutral-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

