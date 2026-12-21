"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { parseRegion } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import { loadStoredRegion, storeRegionPreference } from "@/lib/region-preference";

const REGION_EVENT = "soruto:region";

export function readRegionFromLocation(): RegionId {
  if (typeof window === "undefined") return "sdgb";
  const fromUrl = new URL(window.location.href).searchParams.get("region");
  if (fromUrl) return parseRegion(fromUrl);
  return parseRegion(loadStoredRegion() ?? undefined);
}

export function setRegionClient(next: RegionId): void {
  const url = new URL(window.location.href);
  url.searchParams.set("region", next);
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
  storeRegionPreference(next);
  window.dispatchEvent(new Event(REGION_EVENT));
}

export function useRegion(): RegionId {
  const searchParams = useSearchParams();
  const initial = parseRegion(searchParams.get("region"));
  const [region, setRegion] = useState<RegionId>(initial);

  useEffect(() => {
    const sync = () => setRegion(readRegionFromLocation());
    window.addEventListener(REGION_EVENT, sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener(REGION_EVENT, sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  return region;
}
