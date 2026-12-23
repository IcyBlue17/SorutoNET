"use client";

import { useEffect } from "react";
import { CatalogImage } from "@/components/catalog-image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { prefetchCatalog } from "@/lib/client/catalog-cache";
import { useRegion } from "@/lib/client/region-store";
import { buildApiPath } from "@/lib/client/url";
import { cn } from "@/lib/utils";
import { RegionSwitcher } from "@/components/region-switcher";

const NAV_ITEMS = [
  {
    href: "/",
    label: "收藏品",
    match: (path: string) => path === "/" || path.startsWith("/collections"),
    prefetch: (region: string) => {
      prefetchCatalog(
        buildApiPath("/api/v1/collections", { region, kind: "all", pageSize: 48 }),
      );
    },
  },
  {
    href: "/music",
    label: "乐曲",
    match: (path: string) => path.startsWith("/music"),
    prefetch: (region: string) => {
      prefetchCatalog(buildApiPath("/api/v1/music/facets", { region }));
      prefetchCatalog(buildApiPath("/api/v1/music", { region, pageSize: 24 }));
    },
  },
  {
    href: "/items",
    label: "物品",
    match: (path: string) => path.startsWith("/items"),
    prefetch: (region: string) => {
      prefetchCatalog(`/api/v1/items/maps?region=${region}&lite=1`);
      prefetchCatalog(`/api/v1/items/tickets?region=${region}`);
    },
  },
  {
    href: "/badge",
    label: "名片",
    match: (path: string) => path.startsWith("/badge"),
    prefetch: null,
  },
  {
    href: "/docs",
    label: "API",
    match: (path: string) => path.startsWith("/docs"),
    prefetch: null,
  },
];

export function SiteHeader() {
  const pathname = usePathname();
  const region = useRegion();

  // Idle preload: warm the default data of the main tabs for the current region.
  useEffect(() => {
    const warm = () => {
      prefetchCatalog(
        buildApiPath("/api/v1/collections", { region, kind: "all", pageSize: 48 }),
      );
      prefetchCatalog(buildApiPath("/api/v1/music/facets", { region }));
      prefetchCatalog(buildApiPath("/api/v1/music", { region, pageSize: 24 }));
    };
    const later = () => prefetchCatalog(`/api/v1/items/maps?region=${region}&lite=1`);
    const first = window.setTimeout(warm, 500);
    const second = window.setTimeout(later, 1600);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(second);
    };
  }, [region]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          onPointerEnter={() => NAV_ITEMS[0].prefetch?.(region)}
          title="SorutoNET"
          aria-label="SorutoNET"
          className="mr-2 flex shrink-0 items-center"
        >
          <span className="relative block size-8 shrink-0 overflow-hidden rounded-lg">
            <CatalogImage
              src="/dex.webp"
              alt="SorutoNET"
              loading="eager"
              sizes="32px"
              imgClassName="object-cover"
            />
          </span>
        </Link>

        <nav className="scrollbar-none flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                onPointerEnter={() => item.prefetch?.(region)}
                onFocus={() => item.prefetch?.(region)}
                className={cn(
                  "inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-neutral-900 font-medium text-white"
                    : "text-muted-foreground hover:bg-neutral-100 hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <RegionSwitcher />
      </div>
    </header>
  );
}
