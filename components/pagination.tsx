"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  className?: string;
  onPageChange: (page: number) => void;
  prefetchPage?: (page: number) => void;
}

function pageWindow(page: number, totalPages: number): Array<number | "…"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= totalPages - 2) {
    [totalPages - 1, totalPages - 2, totalPages - 3].forEach((p) => pages.add(p));
  }
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: Array<number | "…"> = [];
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (i > 0 && current - sorted[i - 1] > 1) result.push("…");
    result.push(current);
  }
  return result;
}

export function Pagination({
  page,
  totalPages,
  total,
  className,
  onPageChange,
  prefetchPage,
}: PaginationProps) {
  if (totalPages <= 1) {
    return total !== undefined ? (
      <p className={cn("text-xs text-muted-foreground", className)}>
        共 {total.toLocaleString("zh-CN")} 条
      </p>
    ) : null;
  }

  const baseButton =
    "inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-border px-2 text-sm transition-colors disabled:opacity-40";
  const pages = pageWindow(page, totalPages);

  return (
    <nav
      aria-label="分页"
      className={cn("flex flex-wrap items-center justify-between gap-3", className)}
    >
      <p className="text-xs text-muted-foreground">
        第 {page} / {totalPages} 页{total !== undefined
          ? ` · 共 ${total.toLocaleString("zh-CN")} 条`
          : ""}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          onPointerEnter={() => page > 1 && prefetchPage?.(page - 1)}
          onFocus={() => page > 1 && prefetchPage?.(page - 1)}
          aria-label="上一页"
          className={cn(baseButton, page > 1 && "hover:bg-muted")}
        >
          <ChevronLeft className="size-4" />
        </button>

        {pages.map((item, index) =>
          item === "…" ? (
            <span key={`gap-${index}`} className="px-1 text-xs text-muted-foreground">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? "page" : undefined}
              onClick={() => item !== page && onPageChange(item)}
              onPointerEnter={() => item !== page && prefetchPage?.(item)}
              onFocus={() => item !== page && prefetchPage?.(item)}
              className={cn(
                baseButton,
                item === page
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "hover:bg-muted",
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          onPointerEnter={() => page < totalPages && prefetchPage?.(page + 1)}
          onFocus={() => page < totalPages && prefetchPage?.(page + 1)}
          aria-label="下一页"
          className={cn(baseButton, page < totalPages && "hover:bg-muted")}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
