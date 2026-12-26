"use client";

import { useState } from "react";

import { KaleidxPanel, type KaleidxResponse } from "@/components/items/kaleidx-panel";
import { MapsPanel, type MapsResponse } from "@/components/items/maps-panel";
import { RefPanel } from "@/components/items/ref-panel";
import { TicketsPanel, type TicketsResponse } from "@/components/items/tickets-panel";
import { ItemsNav } from "@/components/items-nav";
import type { RefTableResult } from "@/components/items/ref-table-view";
import { prefetchCatalog } from "@/lib/client/catalog-cache";
import { useRegion, useRegionIntent } from "@/lib/client/region-store";
import { withRegionParam } from "@/lib/client/url";
import { regionLabel } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import { itemsApiPath, type ItemTab } from "@/lib/item-tabs";
import type { CatalogInitial } from "@/lib/query";

type PanelInitialData = MapsResponse & TicketsResponse & KaleidxResponse & RefTableResult;

interface ItemsBrowserProps {
  initialTab?: ItemTab;
  initialRegion?: RegionId;
  initialData?: CatalogInitial<unknown>;
}

export function ItemsBrowser({
  initialTab = "maps",
  initialRegion,
  initialData,
}: ItemsBrowserProps) {
  const region = useRegion(initialRegion);
  const [tab, setTab] = useState<ItemTab>(initialTab);
  const initial = initialData as CatalogInitial<PanelInitialData> | undefined;

  useRegionIntent((next) => prefetchCatalog(withRegionParam(itemsApiPath(tab, region), next)));

  function selectTab(next: ItemTab) {
    if (next === tab) return;
    setTab(next);
    prefetchCatalog(itemsApiPath(next, region));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">物品查询</h1>
        <p className="mt-1 text-sm text-muted-foreground">{regionLabel(region)}</p>
      </div>

      <ItemsNav
        active={tab}
        onChange={selectTab}
        prefetchTab={(next) => prefetchCatalog(itemsApiPath(next, region))}
      />

      {tab === "maps" ? (
        <MapsPanel region={region} initial={initial} />
      ) : tab === "tickets" ? (
        <TicketsPanel region={region} initial={initial} />
      ) : tab === "kaleidx" ? (
        <KaleidxPanel region={region} initial={initial} />
      ) : (
        <RefPanel region={region} table={tab} initial={initial} />
      )}
    </div>
  );
}

export function ItemsBrowserSkeleton() {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">物品查询</h1>
        <div className="mx-auto mt-2 h-4 w-24 animate-pulse rounded bg-neutral-100" />
      </div>
      <div className="flex justify-center gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-8 w-20 animate-pulse rounded-full bg-neutral-100" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-44 animate-pulse rounded-2xl border border-border bg-neutral-50" />
        ))}
      </div>
    </div>
  );
}
