"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { CatalogImage } from "@/components/catalog-image";
import { DetailModal } from "@/components/detail-modal";
import { LoadError } from "@/components/load-error";
import { Pagination } from "@/components/pagination";
import { TitleImage } from "@/components/title-image";
import { prefetchCatalog, useCatalog } from "@/lib/client/catalog-cache";
import type { CollectionListResult } from "@/lib/catalog/collections";
import type { RegionId } from "@/lib/catalog/types";
import { buildApiPath } from "@/lib/query";
import { cn } from "@/lib/utils";

export type PickerKind = "plate" | "icon" | "title" | "frame";

export function pickerListPath(
  kind: PickerKind,
  region: RegionId,
  q: string,
  page: number,
): string {
  return buildApiPath("/api/v1/collections", {
    region,
    kind,
    q: q || undefined,
    page: page > 1 ? page : undefined,
    pageSize: 24,
  });
}

interface CollectiblePickerModalProps {
  kind: PickerKind;
  label: string;
  region: RegionId;
  value: number;
  onSelect: (id: number) => void;
  onClose: () => void;
}

function gridClass(kind: PickerKind): string {
  if (kind === "icon") return "grid-cols-3 sm:grid-cols-5";
  return "grid-cols-1 sm:grid-cols-2";
}

export function CollectiblePickerModal({
  kind,
  label,
  region,
  value,
  onSelect,
  onClose,
}: CollectiblePickerModalProps) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const path = pickerListPath(kind, region, q, page);
  const { data, loading, error, retry } = useCatalog<CollectionListResult>(path);

  return (
    <DetailModal className="max-w-3xl" label={`选择${label}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-baseline justify-between gap-3 pr-10">
          <h2 className="text-lg font-semibold tracking-tight">选择{label}</h2>
          {data ? (
            <span className="text-xs text-muted-foreground">
              共 {data.filteredTotal.toLocaleString("zh-CN")} 项
            </span>
          ) : null}
        </div>

        <form
          className="relative w-full"
          onSubmit={(event) => {
            event.preventDefault();
            const next = new FormData(event.currentTarget).get("q");
            setQ(typeof next === "string" ? next.trim() : "");
            setPage(1);
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            key={q}
            name="q"
            defaultValue={q}
            placeholder="搜索名称或 ID"
            autoFocus
            enterKeyHint="search"
            aria-label={`搜索${label}`}
            className="h-10 w-full rounded-xl border border-neutral-900/80 bg-white pr-3 pl-10 text-sm text-neutral-900 outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-neutral-900/10"
          />
          <button type="submit" className="sr-only">
            搜索
          </button>
        </form>

        {error ? (
          <LoadError message={error} onRetry={retry} />
        ) : !data ? (
          loading ? (
            <div className={cn("grid gap-3", gridClass(kind))}>
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="rounded-xl border border-neutral-200 bg-white p-2.5">
                  <div
                    className={cn(
                      "animate-pulse rounded-lg bg-neutral-100",
                      kind === "icon"
                        ? "aspect-square"
                        : kind === "title"
                          ? "aspect-[276/36]"
                          : "aspect-[720/200]",
                    )}
                  />
                  <div className="mx-auto mt-2 h-3 w-2/3 animate-pulse rounded bg-neutral-100" />
                  <div className="mx-auto mt-1.5 h-2 w-1/3 animate-pulse rounded bg-neutral-100" />
                </div>
              ))}
            </div>
          ) : null
        ) : data.items.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            没有找到符合条件的收藏品，换个关键词试试。
          </p>
        ) : (
          <div className={cn("grid gap-3", gridClass(kind))}>
            {data.items.map((entry) => {
              const selected = entry.id === value;
              const name = entry.name || entry.detail?.name || `#${entry.id}`;
              return (
                <button
                  key={`${entry.kind}-${entry.id}`}
                  type="button"
                  onClick={() => {
                    onSelect(entry.id);
                    onClose();
                  }}
                  className={cn(
                    "rounded-xl border bg-white p-2.5 text-left transition",
                    selected
                      ? "border-neutral-900 ring-1 ring-neutral-900"
                      : "border-neutral-200 hover:border-neutral-400",
                  )}
                >
                  {kind === "title" ? (
                    <div className="flex aspect-[276/36] items-center justify-center">
                      <TitleImage
                        name={name}
                        rarity={entry.rarity}
                        region={region}
                        alt={name}
                        sizes="(max-width: 640px) 100vw, 320px"
                      />
                    </div>
                  ) : kind === "icon" ? (
                    <div className="flex aspect-square items-center justify-center p-1">
                      <CatalogImage src={entry.imageUrl} alt={name} sizes="160px" />
                    </div>
                  ) : (
                    <div className="flex aspect-[720/200] items-center justify-center">
                      <CatalogImage
                        src={
                          kind === "frame" && entry.defaultBackground
                            ? entry.defaultBackground
                            : entry.imageUrl
                        }
                        alt={name}
                        sizes="(max-width: 640px) 100vw, 320px"
                      />
                    </div>
                  )}
                  <p className="mt-1.5 line-clamp-1 text-center text-sm font-medium text-neutral-900">
                    {name}
                  </p>
                  <p className="mt-0.5 text-center font-mono text-xs text-muted-foreground">
                    #{entry.id}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        <Pagination
          page={data?.page ?? page}
          totalPages={data?.totalPages ?? 1}
          total={data?.filteredTotal}
          onPageChange={setPage}
          prefetchPage={(nextPage) => prefetchCatalog(pickerListPath(kind, region, q, nextPage))}
        />
      </div>
    </DetailModal>
  );
}
