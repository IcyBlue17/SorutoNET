"use client";

export { buildApiPath } from "@/lib/query";

export function otherRegion(region: "sdgb" | "sdga"): "sdgb" | "sdga" {
  return region === "sdgb" ? "sdga" : "sdgb";
}

export function withRegionParam(apiPath: string, region: string): string {
  const url = new URL(apiPath, "http://local");
  url.searchParams.set("region", region);
  return `${url.pathname}${url.search}`;
}
