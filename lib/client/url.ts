"use client";

export { buildApiPath } from "@/lib/query";

export function replaceUrlParams(
  patch: Record<string, string | number | boolean | undefined | null>,
  pathname?: string,
): void {
  const url = new URL(window.location.href);
  if (pathname) {
    url.pathname = pathname;
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === null || value === false || value === "") {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, String(value));
    }
  }
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
}

export function otherRegion(region: "sdgb" | "sdga"): "sdgb" | "sdga" {
  return region === "sdgb" ? "sdga" : "sdgb";
}

export function withRegionParam(apiPath: string, region: string): string {
  const url = new URL(apiPath, "http://local");
  url.searchParams.set("region", region);
  return `${url.pathname}${url.search}`;
}
