"use client";

import { useEffect } from "react";

import { getGsap, prefersReducedMotion } from "@/lib/client/gsap";
import { setRegionClient, useRegion } from "@/lib/client/region-store";
import { loadStoredRegion } from "@/lib/region-preference";
import { REGIONS } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function RegionSwitcher() {
  const region = useRegion();

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("region")) return;
    const stored = loadStoredRegion();
    if (stored && stored !== region) setRegionClient(stored);
  }, [region]);

  function switchRegion(nextRegion: RegionId, element: HTMLElement) {
    if (nextRegion === region) return;
    if (!prefersReducedMotion()) {
      const gsap = getGsap();
      gsap.fromTo(
        element,
        { scale: 0.92 },
        { scale: 1, duration: 0.34, ease: "back.out(2.2)", clearProps: "transform" },
      );
    }
    setRegionClient(nextRegion);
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
