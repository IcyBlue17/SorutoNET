"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";

import { NavLink } from "@/components/nav-link";
import { RegionSwitcher } from "@/components/region-switcher";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/",
    label: "收藏品",
    match: (path: string) => path === "/" || path.startsWith("/collections"),
  },
  {
    href: "/music",
    label: "乐曲",
    match: (path: string) => path.startsWith("/music"),
  },
  {
    href: "/items",
    label: "物品",
    match: (path: string) => path.startsWith("/items"),
  },
  {
    href: "/badge",
    label: "名片",
    match: (path: string) => path.startsWith("/badge"),
  },
  {
    href: "/docs",
    label: "API",
    match: (path: string) => path.startsWith("/docs"),
  },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
        <NavLink
          href="/"
          title="SorutoNET"
          aria-label="SorutoNET"
          className="mr-2 flex shrink-0 items-center"
        >
          <Image
            src="/dex.webp"
            alt="SorutoNET"
            width={32}
            height={32}
            loading="eager"
            className="size-8 rounded-lg object-cover"
          />
        </NavLink>

        <nav
          aria-label="主导航"
          className="scrollbar-none flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <NavLink
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-neutral-900 font-medium text-white"
                    : "text-muted-foreground hover:bg-neutral-100 hover:text-foreground",
                )}
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <RegionSwitcher />
      </div>
    </header>
  );
}
