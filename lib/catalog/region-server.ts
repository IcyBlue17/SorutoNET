import { cookies } from "next/headers";

import { isRegionId, parseRegion } from "./regions";
import { REGION_COOKIE_NAME } from "@/lib/region-preference";
import type { RegionId } from "./types";

/** Resolves region on the server: explicit ?region= override > cookie > default. */
export async function resolveServerRegion(explicit?: string): Promise<RegionId> {
  if (isRegionId(explicit)) return explicit;
  const store = await cookies();
  return parseRegion(store.get(REGION_COOKIE_NAME)?.value);
}
