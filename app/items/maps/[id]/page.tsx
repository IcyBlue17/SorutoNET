import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { MapDetailView } from "@/components/map-detail-view";
import { getMapDetail } from "@/lib/catalog/items";
import { CatalogError } from "@/lib/catalog/upstream";
import { parseRegion } from "@/lib/catalog/regions";
import { spText } from "@/lib/params";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  return { title: `地图 #${(await params).id}` };
}

export default async function MapDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  const sp = await searchParams;
  const region = parseRegion(spText(sp, "region"));
  if (!Number.isFinite(id)) notFound();

  const { map, musicTitles } = await getMapDetail(region, id).catch((error: unknown) => {
    if (error instanceof CatalogError && error.status === 404) notFound();
    throw error;
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
      <Link
        href={`/items?tab=maps&region=${region}`}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回地图
      </Link>
      <div className="rounded-2xl border border-border bg-white p-4 sm:p-6">
        <MapDetailView map={map} musicTitles={musicTitles} region={region} />
      </div>
    </div>
  );
}
