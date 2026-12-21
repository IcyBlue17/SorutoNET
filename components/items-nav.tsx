"use client";

import { cn } from "@/lib/utils";

export type ItemTab =
  | "maps"
  | "tickets"
  | "kaleidx"
  | "loginBonus"
  | "closeness"
  | "class";

export const ITEM_TABS: Array<{ key: ItemTab; label: string }> = [
  { key: "maps", label: "地图" },
  { key: "tickets", label: "功能票" },
  { key: "kaleidx", label: "KALEIDXSCOPE" },
  { key: "loginBonus", label: "签到奖励" },
  { key: "closeness", label: "亲密度奖励" },
  { key: "class", label: "阶级表" },
];

export function isItemTab(value: string): value is ItemTab {
  return ITEM_TABS.some((tab) => tab.key === value);
}

interface ItemsNavProps {
  active: ItemTab;
  onChange: (tab: ItemTab) => void;
  prefetchTab?: (tab: ItemTab) => void;
}

export function ItemsNav({ active, onChange, prefetchTab }: ItemsNavProps) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {ITEM_TABS.map((item) => {
        const isActive = item.key === active;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            onPointerEnter={() => !isActive && prefetchTab?.(item.key)}
            onFocus={() => !isActive && prefetchTab?.(item.key)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-900/20 bg-white text-neutral-900 hover:bg-neutral-100",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
