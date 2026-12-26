import type { RegionId } from "./types";

export interface RegionConfig {
  id: RegionId;
  /** Partition key used by the V3 manifest (`sdgb` / `sdga`). */
  regionKey: string;
  /** Short Chinese label. */
  label: string;
  /** Longer description for selectors. */
  description: string;
  /** English label for the API. */
  englishLabel: string;
}

export const REGIONS: RegionConfig[] = [
  {
    id: "sdgb",
    regionKey: "sdgb",
    label: "国服",
    description: "舞萌DX 国服（SDGB）",
    englishLabel: "China Mainland",
  },
  {
    id: "sdga",
    regionKey: "sdga",
    label: "国际服",
    description: "maimai DX International（SDGA）",
    englishLabel: "International",
  },
];

export const DEFAULT_REGION: RegionId = "sdgb";

export function isRegionId(value: unknown): value is RegionId {
  return value === "sdgb" || value === "sdga";
}

export function parseRegion(value: unknown): RegionId {
  return isRegionId(value) ? value : DEFAULT_REGION;
}

export function regionConfig(id: RegionId): RegionConfig {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}

export function regionLabel(id: RegionId): string {
  return regionConfig(id).label;
}

/** Server-rendered pages take their region from the URL alone, so links to non-default regions must carry it. */
export function regionHref(path: string, region: RegionId): string {
  return region === DEFAULT_REGION ? path : `${path}?region=${region}`;
}
