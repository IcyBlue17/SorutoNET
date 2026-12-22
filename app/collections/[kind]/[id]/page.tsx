import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/json-ld";
import { CollectionDetailView } from "@/components/collection-detail-view";
import { getCollectible } from "@/lib/catalog/collections";
import { isCollectionKind } from "@/lib/catalog/kinds";
import { CatalogError } from "@/lib/catalog/upstream";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import { spText } from "@/lib/params";
import { breadcrumbJsonLd, buildPageMetadata, collectibleJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { kind, id: rawId } = await params;
  if (!isCollectionKind(kind)) {
    return buildPageMetadata({
      title: "收藏品未找到 · 舞萌DX",
      description: "未找到对应的舞萌DX 收藏品信息。",
      path: `/collections/${kind}/${rawId}`,
      noIndex: true,
    });
  }
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) {
    return buildPageMetadata({
      title: "收藏品未找到 · 舞萌DX",
      description: "未找到对应的舞萌DX 收藏品信息。",
      path: `/collections/${kind}/${rawId}`,
      noIndex: true,
    });
  }
  const sp = await searchParams;
  const region = await resolveServerRegion(spText(sp, "region"));
  const item = await getCollectible(region, kind, id).catch(() => null);
  if (!item) {
    return buildPageMetadata({
      title: `收藏品 #${id} · 舞萌DX`,
      description: "未找到对应的舞萌DX 收藏品信息。",
      path: `/collections/${kind}/${rawId}`,
      noIndex: true,
    });
  }
  const name = item.name || item.detail?.name || `#${id}`;
  return buildPageMetadata({
    title: `${name}（${item.label}）· 舞萌DX 收藏品`,
    description: `舞萌DX ${item.label}「${name}」(#${item.id})${item.detail?.genre ? ` · 分类：${item.detail.genre}` : ""}${item.detail?.normText ? ` · 获取方式：${item.detail.normText}` : ""}。`,
    image: item.imageUrl,
    twitterCard: "summary",
    path: `/collections/${kind}/${item.id}`,
    keywords: [name, item.label, ...(item.detail?.genre ? [item.detail.genre] : [])],
  });
}

export default async function CollectionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { kind, id: rawId } = await params;
  if (!isCollectionKind(kind)) notFound();
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const sp = await searchParams;
  const region = await resolveServerRegion(spText(sp, "region"));
  const item = await getCollectible(region, kind, id).catch((error: unknown) => {
    if (error instanceof CatalogError && error.status === 404) notFound();
    throw error;
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回列表
      </Link>
      <JsonLd data={collectibleJsonLd(item, `/collections/${kind}/${item.id}`)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "舞萌DX 收藏品查询", path: "/" },
          { name: item.label, path: `/?kind=${kind}` },
          { name: item.name || item.detail?.name || `#${item.id}`, path: `/collections/${kind}/${item.id}` },
        ])}
      />
      <CollectionDetailView item={item} region={region} />
    </div>
  );
}
