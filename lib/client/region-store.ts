"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";

import { DEFAULT_REGION, isRegionId } from "@/lib/catalog/regions";
import type { RegionId } from "@/lib/catalog/types";
import { loadStoredRegion, storeRegionPreference } from "@/lib/region-preference";

const REGION_EVENT = "soruto:region";
const REGION_INTENT_EVENT = "soruto:region-intent";
let memoryRegion: RegionId | null = null;

function readPreferredRegion(): RegionId {
  return memoryRegion ?? loadStoredRegion() ?? DEFAULT_REGION;
}

function subscribeRegion(callback: () => void): () => void {
  window.addEventListener(REGION_EVENT, callback);
  return () => window.removeEventListener(REGION_EVENT, callback);
}

export function saveRegionPreference(next: RegionId): void {
  memoryRegion = next;
  storeRegionPreference(next);
  window.dispatchEvent(new Event(REGION_EVENT));
}

export function setRegionClient(next: RegionId): void {
  const url = new URL(window.location.href);
  if (url.searchParams.has("region")) {
    url.searchParams.delete("region");
    // Passing null (not history.state) lets the router pick up the change in useSearchParams.
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
  saveRegionPreference(next);
}

/** Explicit ?region= wins over the saved preference. */
export function useRegion(initialRegion?: RegionId): RegionId {
  const paramRegion = useSearchParams().get("region");
  const preferred = useSyncExternalStore(
    subscribeRegion,
    readPreferredRegion,
    () => initialRegion ?? DEFAULT_REGION,
  );
  return isRegionId(paramRegion) ? paramRegion : preferred;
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
