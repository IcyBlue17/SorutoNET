"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { KaleidxPanel } from "@/components/items/kaleidx-panel";
import { MapsPanel } from "@/components/items/maps-panel";
import { RefPanel } from "@/components/items/ref-panel";
import { TicketsPanel } from "@/components/items/tickets-panel";
import { ITEM_TABS, ItemsNav, isItemTab, type ItemTab } from "@/components/items-nav";
import { prefetchCatalog } from "@/lib/client/catalog-cache";
import { useRegion } from "@/lib/client/region-store";
import { otherRegion, replaceUrlParams, withRegionParam } from "@/lib/client/url";
import { regionLabel } from "@/lib/catalog/regions";

export function itemsApiPath(tab: ItemTab, region: string): string {
  switch (tab) {
    case "maps":
      return `/api/v1/items/maps?region=${region}&lite=1`;
    case "tickets":
      return `/api/v1/items/tickets?region=${region}`;
    case "kaleidx":
      return `/api/v1/items/kaleidx?region=${region}`;
    default:
      return `/api/v1/items/ref/${tab}?region=${region}`;
  }
}

interface ItemsBrowserProps {
  initialTab?: ItemTab;
}

export function ItemsBrowser({ initialTab = "maps" }: ItemsBrowserProps) {
  const searchParams = useSearchParams();
  const region = useRegion();

  const initial = (() => {
    const table = searchParams.get("table");
    const tab = searchParams.get("tab");
    if (tab && isItemTab(tab)) return tab;
    if (table && isItemTab(table)) return table;
    return initialTab;
  })();

  const [tab, setTab] = useState<ItemTab>(initial);

  // Warm every tab for this region, then the current tab for the other region.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const item of ITEM_TABS) prefetchCatalog(itemsApiPath(item.key, region));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [region]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      prefetchCatalog(withRegionParam(itemsApiPath(tab, region), otherRegion(region)));
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [tab, region]);

  function selectTab(next: ItemTab) {
    if (next === tab) return;
    setTab(next);
    prefetchCatalog(itemsApiPath(next, region));
    replaceUrlParams(
      {
        region,
        tab: next === "maps" ? undefined : next,
        table: undefined,
      },
      "/items",
    );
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
        <MapsPanel region={region} />
      ) : tab === "tickets" ? (
        <TicketsPanel region={region} />
      ) : tab === "kaleidx" ? (
        <KaleidxPanel region={region} />
      ) : (
        <RefPanel region={region} table={tab} />
      )}
    </div>
  );
}

export function ItemsBrowserSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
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
