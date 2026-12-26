"use client";

import { ITEM_TABS, type ItemTab } from "@/lib/item-tabs";
import { cn } from "@/lib/utils";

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
