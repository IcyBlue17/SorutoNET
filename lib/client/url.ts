"use client";

export { buildApiPath } from "@/lib/query";

export function withRegionParam(apiPath: string, region: string): string {
  const url = new URL(apiPath, "http://local");
  url.searchParams.set("region", region);
  return `${url.pathname}${url.search}`;
}
