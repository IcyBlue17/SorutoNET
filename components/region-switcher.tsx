"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { pressPop } from "@/lib/client/motion";
import {
  saveRegionPreference,
  setRegionClient,
  signalRegionIntent,
  useRegion,
} from "@/lib/client/region-store";
import { parseRegion, REGIONS, regionHref } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

// Detail pages are rendered on the server for the region in the URL.
const DETAIL_PAGE = /^\/(?:music|items\/maps|collections\/[^/]+)\/[^/]+$/;

export function RegionSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDetail = DETAIL_PAGE.test(pathname);
  const preferred = useRegion();
  const region = isDetail ? parseRegion(searchParams.get("region")) : preferred;

  function switchRegion(nextRegion: RegionId, element: HTMLElement) {
    if (nextRegion === region) return;
    pressPop(element);
    if (isDetail) {
      saveRegionPreference(nextRegion);
      router.replace(regionHref(pathname, nextRegion), { scroll: false });
    } else {
      setRegionClient(nextRegion);
    }
  }

  return (
    <div
      className="inline-flex shrink-0 items-center rounded-full border border-border bg-muted/60 p-0.5"
      role="group"
      aria-label="切换服务器"
    >
      {REGIONS.map((item) => {
        const active = item.id === region;
        return (
          <button
            key={item.id}
            type="button"
            onClick={(event) => switchRegion(item.id, event.currentTarget)}
            onPointerEnter={() => !active && signalRegionIntent(item.id)}
            onFocus={() => !active && signalRegionIntent(item.id)}
            aria-pressed={active}
            title={item.description}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              active
                ? "bg-neutral-900 text-white"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
