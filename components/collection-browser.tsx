"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { CatalogImage } from "@/components/catalog-image";
import { KiraFrameImage } from "@/components/kira-frame";
import { DefaultFrameImage } from "@/components/default-frame";
import { TitleImage } from "@/components/title-image";
import { CollectionDetailView } from "@/components/collection-detail-view";
import { DetailModal } from "@/components/detail-modal";
import { LoadError } from "@/components/load-error";
import { Pagination } from "@/components/pagination";
import { RarityBadge } from "@/components/badges";
import { prefetchCatalog, useCatalog } from "@/lib/client/catalog-cache";
import { prefersReducedMotion, pressPop } from "@/lib/client/motion";
import { useRegion, useRegionIntent } from "@/lib/client/region-store";
import { useReveal } from "@/lib/client/use-reveal";
import { withRegionParam } from "@/lib/client/url";
import { COLLECTION_KINDS } from "@/lib/catalog/kinds";
import { regionHref, regionLabel } from "@/lib/catalog/regions";
import type { CollectionListResult } from "@/lib/catalog/collections";
import type { CollectionEntry, RegionId } from "@/lib/catalog/types";
import {
  collectionApiPath,
  collectionQueryStateFromSearchParams,
  type CollectionQueryState,
} from "@/lib/collection-query";
import type { CatalogInitial } from "@/lib/query";
import { cn } from "@/lib/utils";

const CATEGORY_TABS = [
  { kind: "all", label: "全部" },
  { kind: "plate", label: "姓名框" },
  { kind: "icon", label: "头像" },
  { kind: "partner", label: "搭档" },
  { kind: "chara", label: "旅行伙伴" },
  { kind: "frame", label: "背景框" },
  { kind: "title", label: "称号" },
] as const;

const selectClass =
  "h-8 rounded-full border border-border bg-white px-3 text-xs text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

export function CollectionBrowser({
  initialRegion,
  initialData,
}: {
  initialRegion?: RegionId;
  initialData?: CatalogInitial<CollectionListResult>;
}) {
  const searchParams = useSearchParams();
  const region = useRegion(initialRegion);

  const [initialState] = useState(() => collectionQueryStateFromSearchParams(searchParams));
  const [kind, setKind] = useState(initialState.kind);
  const [q, setQ] = useState(initialState.q);
  const [genre, setGenre] = useState(initialState.genre);
  const [sort, setSort] = useState(initialState.sort);
  const [page, setPage] = useState(initialState.page);
  const [selected, setSelected] = useState<CollectionEntry | null>(null);

  const state: CollectionQueryState = { kind, q, genre, sort, page };
  const apiPath = collectionApiPath(region, state);
  const { data: result, loading, error, retry } = useCatalog<CollectionListResult>(
    apiPath,
    initialData,
  );

  useRegionIntent((next) => prefetchCatalog(withRegionParam(apiPath, next)));

  const gridRef = useRef<HTMLDivElement>(null);
  useReveal(
    gridRef,
    result ? `${apiPath}:${result.items.length}` : "empty",
    Boolean(initialData),
  );

  function prefetchState(patch: Partial<CollectionQueryState>) {
    prefetchCatalog(collectionApiPath(region, { ...state, ...patch }));
  }

  function selectKind(nextKind: string, element: HTMLElement) {
    if (nextKind === kind) return;
    pressPop(element);
    const next = { kind: nextKind, q, genre: "", sort, page: 1 };
    setKind(next.kind);
    setGenre("");
    setPage(1);
    prefetchCatalog(collectionApiPath(region, next));
  }

  function submitSearch(value: string) {
    const next = { kind, q: value, genre, sort, page: 1 };
    setQ(value);
    setPage(1);
    prefetchCatalog(collectionApiPath(region, next));
  }

  function selectGenre(value: string) {
    const next = { kind, q, genre: value, sort, page: 1 };
    setGenre(value);
    setPage(1);
    prefetchCatalog(collectionApiPath(region, next));
  }

  function selectSort(value: string) {
    const next = { kind, q, genre, sort: value, page: 1 };
    setSort(value);
    setPage(1);
    prefetchCatalog(collectionApiPath(region, next));
  }

  function goToPage(nextPage: number) {
    const next = { kind, q, genre, sort, page: nextPage };
    setPage(nextPage);
    prefetchCatalog(collectionApiPath(region, next));
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  const wideGrid = kind === "plate" || kind === "frame";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">舞萌DX 收藏品查询</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {regionLabel(region)}
          {result
            ? ` · 共 ${result.total.toLocaleString("zh-CN")} 项${
                result.filteredTotal !== result.total
                  ? ` · 找到 ${result.filteredTotal.toLocaleString("zh-CN")} 项`
                  : ""
              }`
            : " · 加载中…"}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = tab.kind === kind;
          return (
            <button
              key={tab.kind}
              type="button"
              onClick={(event) => selectKind(tab.kind, event.currentTarget)}
              onPointerEnter={() => prefetchState({ kind: tab.kind, genre: "", page: 1 })}
              onFocus={() => prefetchState({ kind: tab.kind, genre: "", page: 1 })}
              aria-pressed={active}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-900/20 bg-white text-neutral-900 hover:bg-neutral-100",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="w-full">
        <form
          className="relative mx-auto w-full max-w-xl"
          onSubmit={(event) => {
            event.preventDefault();
            const value = new FormData(event.currentTarget).get("q");
            submitSearch(typeof value === "string" ? value.trim() : "");
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            key={q}
            name="q"
            defaultValue={q}
            placeholder="搜索名称或 ID"
            enterKeyHint="search"
            aria-label="搜索收藏品"
            className="h-12 w-full rounded-2xl border border-neutral-900/80 bg-white pr-4 pl-11 text-sm text-neutral-900 outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-neutral-900/10"
          />
          <button type="submit" className="sr-only">
            搜索
          </button>
        </form>

        {result ? (
          <div className="mx-auto mt-3 flex max-w-xl flex-wrap items-center justify-center gap-2">
            {kind !== "all" && result.genres.length > 0 ? (
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="whitespace-nowrap">分类</span>
                <select
                  aria-label="按分类筛选"
                  className={selectClass}
                  value={genre}
                  onChange={(event) => selectGenre(event.target.value)}
                >
                  <option value="">全部</option>
                  {result.genres.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}（{item.count}）
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="whitespace-nowrap">排序</span>
              <select
                aria-label="排序方式"
                className={selectClass}
                value={sort}
                onChange={(event) => selectSort(event.target.value)}
              >
                <option value="default">默认顺序</option>
                <option value="id_asc">ID 升序</option>
                <option value="id_desc">ID 降序</option>
                <option value="name">名称</option>
              </select>
            </label>
          </div>
        ) : null}
      </div>

      {error ? (
        <LoadError message={error} onRetry={retry} />
      ) : !result ? (
        loading ? (
          <CollectionGridSkeleton wide={wideGrid} />
        ) : null
      ) : result.items.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          没有找到符合条件的收藏品，换个关键词或分类试试。
        </p>
      ) : (
        <div
          ref={gridRef}
          className={cn(
            "grid gap-4",
            wideGrid
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
          )}
        >
          {result.items.map((entry, index) => {
            const eager = index < (wideGrid ? 3 : 5);
            const config = COLLECTION_KINDS[entry.kind];
            const isTitle = entry.kind === "title";
            const hasImage = (config?.hasImage ?? false) || isTitle;
            const wideCard = entry.kind === "plate" || entry.kind === "frame";
            const isIcon = entry.kind === "icon";
            const name = entry.name || entry.detail?.name || `#${entry.id}`;
            return (
              <button
                key={`${entry.kind}-${entry.id}`}
                type="button"
                data-reveal
                onClick={() => setSelected(entry)}
                className="group block h-full w-full text-left"
              >
                <div className="h-full rounded-2xl border border-neutral-200/80 bg-white p-3 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:border-neutral-400">
                  {hasImage ? (
                    <>
                      <div
                        className={cn(
                          "flex items-center justify-center overflow-hidden",
                          isTitle
                            ? "aspect-[276/64] px-1"
                            : wideCard
                              ? "aspect-[720/200]"
                              : "aspect-square",
                          isIcon && "p-2",
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-center justify-center",
                            isTitle
                              ? "w-full"
                              : isIcon
                                ? "mx-auto aspect-square w-[78%]"
                                : "h-full w-full",
                          )}
                        >
                          {isTitle ? (
                            <TitleImage
                              name={name}
                              rarity={entry.rarity}
                              region={region}
                              alt={name}
                              loading={eager ? "eager" : "lazy"}
                              sizes={
                                wideCard
                                  ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                  : "(max-width: 640px) 45vw, 220px"
                              }
                            />
                          ) : entry.effect ? (
                            <KiraFrameImage
                              frameId={entry.id}
                              src={entry.imageUrl}
                              effect={entry.effect}
                              alt={name}
                              loading={eager ? "eager" : "lazy"}
                              sizes={
                                wideCard
                                  ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                  : "220px"
                              }
                            />
                          ) : entry.defaultBackground ? (
                            <DefaultFrameImage
                              src={entry.defaultBackground}
                              alt={name}
                              loading={eager ? "eager" : "lazy"}
                              sizes={
                                wideCard
                                  ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                  : "220px"
                              }
                            />
                          ) : (
                            <CatalogImage
                              src={entry.imageUrl}
                              alt={name}
                              loading={eager ? "eager" : "lazy"}
                              sizes={
                                wideCard
                                  ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                  : isIcon
                                    ? "160px"
                                    : "(max-width: 640px) 45vw, 220px"
                              }
                            />
                          )}
                        </div>
                      </div>
                      <p className="mt-2 line-clamp-1 text-center text-sm font-medium text-neutral-900">
                        {name}
                      </p>
                      <p className="mt-0.5 text-center font-mono text-xs text-muted-foreground">
                        #{entry.id}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex aspect-square items-center justify-center p-2 text-center">
                        <div className="space-y-1.5">
                          {entry.rarity !== "normal" ? <RarityBadge rarity={entry.rarity} /> : null}
                          <p className="line-clamp-3 text-sm font-medium text-neutral-900">
                            {name}
                          </p>
                        </div>
                      </div>
                      <p className="mt-1 text-center font-mono text-xs text-muted-foreground">
                        #{entry.id}
                      </p>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {result ? (
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.filteredTotal}
          onPageChange={goToPage}
          prefetchPage={(nextPage) => prefetchState({ page: nextPage })}
        />
      ) : null}

      {selected ? (
        <DetailModal
          key={`${selected.kind}-${selected.id}-${region}`}
          className="max-w-3xl"
          label="收藏品详情"
          href={regionHref(`/collections/${selected.kind}/${selected.id}`, region)}
          onClose={() => setSelected(null)}
        >
          <CollectionDetailView item={selected} region={region} />
        </DetailModal>
      ) : null}
    </div>
  );
}

function CollectionGridSkeleton({ wide }: { wide: boolean }) {
  return (
    <div
      className={cn(
        "grid gap-4",
        wide
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
      )}
    >
      {Array.from({ length: wide ? 6 : 15 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-neutral-200/80 bg-white p-3 shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
        >
          <div className={cn("animate-pulse rounded-xl bg-neutral-100", wide ? "aspect-[720/200]" : "aspect-square")} />
          <div className="mx-auto mt-2 h-3 w-2/3 animate-pulse rounded bg-neutral-100" />
          <div className="mx-auto mt-1.5 h-2 w-1/3 animate-pulse rounded bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}

export function CollectionBrowserSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">舞萌DX 收藏品查询</h1>
        <div className="mx-auto mt-2 h-4 w-32 animate-pulse rounded bg-neutral-100" />
      </div>
      <div className="flex justify-center gap-2">
        {Array.from({ length: 7 }).map((_, index) => (
          <div key={index} className="h-8 w-16 animate-pulse rounded-full bg-neutral-100" />
        ))}
      </div>
      <div className="mx-auto h-12 w-full max-w-xl animate-pulse rounded-2xl bg-neutral-100" />
      <CollectionGridSkeleton wide={false} />
    </div>
  );
}
