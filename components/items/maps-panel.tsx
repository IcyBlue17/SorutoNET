"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Map as MapIcon, Search } from "lucide-react";

import { CatalogImage } from "@/components/catalog-image";
import { MapDetailModal } from "@/components/map-detail-modal";
import { LoadError } from "@/components/load-error";
import { TagBadge } from "@/components/badges";
import { prefetchCatalog, useCatalog } from "@/lib/client/catalog-cache";
import { useReveal } from "@/lib/client/use-reveal";
import { regionLabel } from "@/lib/catalog/regions";
import type { MapSummary } from "@/lib/catalog/items";
import type { RegionId } from "@/lib/catalog/types";
import { itemsApiPath } from "@/lib/item-tabs";
import type { CatalogInitial } from "@/lib/query";

export interface MapsResponse {
  region: RegionId;
  count: number;
  maps: MapSummary[];
}

export function MapsPanel({
  region,
  initial,
}: {
  region: RegionId;
  initial?: CatalogInitial<MapsResponse>;
}) {
  const { data, error, retry } = useCatalog<MapsResponse>(itemsApiPath("maps", region), initial);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [selected, setSelected] = useState<MapSummary | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const allMaps = data?.maps;
  const maps = useMemo(() => {
    const list = allMaps ?? [];
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (map) =>
        String(map.id).includes(q) ||
        (map.name ?? "").toLowerCase().includes(q) ||
        (map.infoName ?? "").toLowerCase().includes(q) ||
        (map.netOpenName?.str ?? "").toLowerCase().includes(q) ||
        (map.bonusMusic?.str ?? "").toLowerCase().includes(q),
    );
  }, [allMaps, deferredQuery]);

  useReveal(gridRef, data ? `${region}:${data.maps.length}` : "empty", Boolean(initial));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {regionLabel(region)} · 共 {data ? data.count : "…"} 个区域
          {query.trim() ? ` · 筛选后 ${maps.length} 个` : ""}
        </p>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索区域名称、ID、开放版本或奖励曲"
            aria-label="搜索地图"
            className="h-10 w-full rounded-xl border border-border bg-white pr-3 pl-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </div>
      </div>

      {error ? (
        <LoadError message={error} onRetry={retry} />
      ) : !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-border bg-white">
              <div className="h-32 animate-pulse bg-neutral-100" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-100" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-100" />
              </div>
            </div>
          ))}
        </div>
      ) : maps.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          没有找到符合条件的地图，换个关键词试试。
        </p>
      ) : (
        <div ref={gridRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {maps.map((map) => {
            const accent = map.color?.colorDark ?? map.color?.color ?? "#9ca3af";
            const detailUrl = `/api/v1/items/maps/${map.id}?region=${region}`;
            return (
              <button
                key={map.id}
                type="button"
                data-reveal
                onClick={() => setSelected(map)}
                onPointerEnter={() => prefetchCatalog(detailUrl)}
                onFocus={() => prefetchCatalog(detailUrl)}
                className="group block h-full w-full text-left"
              >
                <div className="h-full overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition hover:border-neutral-400">
                  <div className="relative flex h-32 items-center justify-center overflow-hidden border-b border-border bg-neutral-50 p-4">
                    {map.imageUrl ? (
                      <div className="size-24">
                        <CatalogImage
                          src={map.imageUrl}
                          alt={map.name ?? `地图 ${map.id}`}
                          sizes="96px"
                        />
                      </div>
                    ) : (
                      <div className="flex size-24 items-center justify-center rounded-xl bg-neutral-200/70 text-neutral-400">
                        <MapIcon className="size-8" aria-hidden />
                      </div>
                    )}
                    <span
                      className="absolute top-2 left-2 size-3 rounded-full border border-white"
                      style={{ backgroundColor: accent }}
                      title={map.color?.name ?? map.color?.str}
                    />
                  </div>
                  <div className="space-y-1.5 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm leading-snug font-medium">
                        {map.name || map.infoName || `地图 #${map.id}`}
                      </div>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        #{map.id}
                      </span>
                    </div>
                    {map.infoName && map.name !== map.infoName ? (
                      <p className="line-clamp-1 text-sm text-muted-foreground">{map.infoName}</p>
                    ) : null}
                    <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-muted-foreground">
                      {map.isCollabo ? <TagBadge>联动</TagBadge> : null}
                      {map.isInfinity ? <TagBadge>无限</TagBadge> : null}
                      {map.netOpenName?.str ? <TagBadge>{map.netOpenName.str}</TagBadge> : null}
                      {map.maxDistance ? (
                        <span>距离 {map.maxDistance.toLocaleString("zh-CN")} km</span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selected ? (
        <MapDetailModal
          key={`${region}-${selected.id}`}
          mapId={selected.id}
          region={region}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
