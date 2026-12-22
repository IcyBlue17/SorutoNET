import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/json-ld";
import { MapDetailView } from "@/components/map-detail-view";
import { getMapDetail } from "@/lib/catalog/items";
import { CatalogError } from "@/lib/catalog/upstream";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import { spText } from "@/lib/params";
import { breadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) {
    return buildPageMetadata({
      title: "地图未找到 · 舞萌DX",
      description: "未找到对应的舞萌DX 区域地图信息。",
      path: `/items/maps/${rawId}`,
      noIndex: true,
    });
  }
  const sp = await searchParams;
  const region = await resolveServerRegion(spText(sp, "region"));
  const detail = await getMapDetail(region, id).catch(() => null);
  if (!detail) {
    return buildPageMetadata({
      title: `地图 #${id} · 舞萌DX`,
      description: "未找到对应的舞萌DX 区域地图信息。",
      path: `/items/maps/${rawId}`,
      noIndex: true,
    });
  }
  const name = detail.map.name || detail.map.infoName || `地图 #${id}`;
  return buildPageMetadata({
    title: `${name} · 舞萌DX 地图`,
    description: `舞萌DX 区域地图「${name}」(#${id})${detail.map.infoName && detail.map.infoName !== name ? ` · ${detail.map.infoName}` : ""}${detail.map.maxDistance ? ` · 总距离 ${detail.map.maxDistance} km` : ""}，查看奖励曲目与解锁进度。`,
    image: detail.map.infoImageUrl ?? detail.map.imageUrl,
    twitterCard: "summary",
    path: `/items/maps/${id}`,
  });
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
  const region = await resolveServerRegion(spText(sp, "region"));
  if (!Number.isFinite(id)) notFound();

  const { map, musicTitles } = await getMapDetail(region, id).catch((error: unknown) => {
    if (error instanceof CatalogError && error.status === 404) notFound();
    throw error;
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
      <Link
        href="/items"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回地图
      </Link>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "首页", path: "/" },
          { name: "舞萌DX 地图查询", path: "/items/maps" },
          { name: map.name || map.infoName || `地图 #${id}`, path: `/items/maps/${id}` },
        ])}
      />
      <MapDetailView map={map} musicTitles={musicTitles} region={region} />
    </div>
  );
}
