"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";

import { parseRegion } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import { loadStoredRegion, storeRegionPreference } from "@/lib/region-preference";

const REGION_EVENT = "soruto:region";
const REGION_INTENT_EVENT = "soruto:region-intent";
let memoryRegion: RegionId | null = null;

export function readRegionFromLocation(): RegionId {
  if (typeof window === "undefined") return "sdgb";
  const fromUrl = new URL(window.location.href).searchParams.get("region");
  if (fromUrl) return parseRegion(fromUrl);
  return memoryRegion ?? loadStoredRegion() ?? parseRegion(undefined);
}

function subscribeRegion(callback: () => void): () => void {
  window.addEventListener(REGION_EVENT, callback);
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener(REGION_EVENT, callback);
    window.removeEventListener("popstate", callback);
  };
}

export function setRegionClient(next: RegionId): void {
  memoryRegion = next;
  const url = new URL(window.location.href);
  if (url.searchParams.has("region")) {
    url.searchParams.delete("region");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }
  storeRegionPreference(next);
  window.dispatchEvent(new Event(REGION_EVENT));
}

export function useRegion(initialRegion?: RegionId): RegionId {
  const searchParams = useSearchParams();
  const paramRegion = searchParams.get("region");
  const fallback = initialRegion ?? parseRegion(paramRegion);
  return useSyncExternalStore(subscribeRegion, readRegionFromLocation, () => fallback);
}

export function signalRegionIntent(next: RegionId): void {
  window.dispatchEvent(new CustomEvent<RegionId>(REGION_INTENT_EVENT, { detail: next }));
}

export function useRegionIntent(onIntent: (next: RegionId) => void): void {
  const onIntentRef = useRef(onIntent);
  useEffect(() => {
    onIntentRef.current = onIntent;
  });
  useEffect(() => {
    const listener = (event: Event) => {
      onIntentRef.current((event as CustomEvent<RegionId>).detail);
    };
    window.addEventListener(REGION_INTENT_EVENT, listener);
    return () => window.removeEventListener(REGION_INTENT_EVENT, listener);
  }, []);
}
