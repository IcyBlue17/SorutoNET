"use client";

import { useRef } from "react";

import { CatalogImage } from "@/components/catalog-image";
import { LoadError } from "@/components/load-error";
import { TagBadge } from "@/components/badges";
import { Card } from "@/components/ui/card";
import { useCatalog } from "@/lib/client/catalog-cache";
import { useReveal } from "@/lib/client/use-reveal";
import { regionLabel } from "@/lib/catalog/regions";
import type { RegionId, TicketEntry } from "@/lib/catalog/types";
import { itemsApiPath } from "@/lib/item-tabs";
import type { CatalogInitial } from "@/lib/query";

export interface TicketsResponse {
  region: RegionId;
  count: number;
  tickets: Array<TicketEntry & { imageUrl?: string | null }>;
}

const TICKET_KIND_LABELS: Record<string, string> = {
  Paid: "付费",
  Event: "活动",
  Free: "免费",
  Link: "联动",
  ShopWeekly: "每周兑换",
  ShopChara: "伙伴兑换",
};

export function TicketsPanel({
  region,
  initial,
}: {
  region: RegionId;
  initial?: CatalogInitial<TicketsResponse>;
}) {
  const { data, error, retry } = useCatalog<TicketsResponse>(
    itemsApiPath("tickets", region),
    initial,
  );
  const gridRef = useRef<HTMLDivElement>(null);
  useReveal(gridRef, data ? `${region}:${data.tickets.length}` : "empty", Boolean(initial));

  if (error) {
    return <LoadError message={error} onRetry={retry} />;
  }

  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-40 animate-pulse rounded-2xl border border-border bg-neutral-50" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">
        {regionLabel(region)} · 共 {data.tickets.length} 种
      </p>
      <div ref={gridRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.tickets.map((ticket) => (
          <div key={ticket.id} data-reveal>
            <Card className="h-full">
              <div className="flex gap-3 p-3">
                <div className="size-16 shrink-0 overflow-hidden rounded-lg">
                  <CatalogImage
                    src={ticket.imageUrl}
                    alt={ticket.name ?? `#${ticket.id}`}
                    sizes="64px"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm leading-snug font-medium">
                      {ticket.name || `#${ticket.id}`}
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      #{ticket.id}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {ticket.detail || "—"}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ticket.kind && ticket.kind !== "None" ? (
                      <TagBadge>{TICKET_KIND_LABELS[ticket.kind] ?? ticket.kind}</TagBadge>
                    ) : null}
                  </div>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 border-t border-border/50 p-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">区域前进倍率</dt>
                  <dd className="font-medium tabular-nums">{ticket.areaPercent ?? "—"}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">旅行伙伴倍率</dt>
                  <dd className="font-medium tabular-nums">
                    {ticket.charaMagnification ?? "—"}%
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">消耗 CREDIT</dt>
                  <dd className="font-medium tabular-nums">{ticket.creditNum ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">持有上限</dt>
                  <dd className="font-medium tabular-nums">{ticket.maxCount ? ticket.maxCount : "—"}</dd>
                </div>
              </dl>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
