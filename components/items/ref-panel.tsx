"use client";

import { useRef } from "react";

import { RefTableView, type RefTableResult } from "@/components/items/ref-table-view";
import { LoadError } from "@/components/load-error";
import { useCatalog } from "@/lib/client/catalog-cache";
import { useReveal } from "@/lib/client/use-reveal";
import type { RefTableName } from "@/lib/catalog/items";
import type { RegionId } from "@/lib/catalog/types";
import { itemsApiPath } from "@/lib/item-tabs";
import type { CatalogInitial } from "@/lib/query";

interface RefPanelProps {
  region: RegionId;
  table: RefTableName;
  initial?: CatalogInitial<RefTableResult>;
}

export function RefPanel({ region, table, initial }: RefPanelProps) {
  const { data, error, retry } = useCatalog<RefTableResult>(
    itemsApiPath(table, region),
    initial,
  );
  const wrapRef = useRef<HTMLDivElement>(null);
  useReveal(wrapRef, data ? `${region}:${table}:${data.count}` : "empty", Boolean(initial));

  if (error) {
    return <LoadError message={error} onRetry={retry} />;
  }
  if (!data) {
    return <div className="h-96 animate-pulse rounded-2xl border border-border bg-neutral-50" />;
  }
  return (
    <div ref={wrapRef} data-reveal>
      <RefTableView data={data} />
    </div>
  );
}
