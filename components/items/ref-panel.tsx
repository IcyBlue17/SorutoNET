"use client";

import { useRef } from "react";

import { RefTableView, type RefTableResult } from "@/components/items/ref-table-view";
import { useCatalog } from "@/lib/client/catalog-cache";
import { useReveal } from "@/lib/client/use-reveal";
import type { RefTableName } from "@/lib/catalog/items";
import type { RegionId } from "@/lib/catalog/types";

interface RefPanelProps {
  region: RegionId;
  table: RefTableName;
}

export function RefPanel({ region, table }: RefPanelProps) {
  const { data, error } = useCatalog<RefTableResult>(
    `/api/v1/items/ref/${table}?region=${region}`,
  );
  const wrapRef = useRef<HTMLDivElement>(null);
  useReveal(wrapRef, data ? `${region}:${table}:${data.count}` : "empty");

  if (error) {
    return <p className="py-16 text-center text-sm text-muted-foreground">{error}</p>;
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
