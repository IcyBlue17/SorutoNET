import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { CollectionDetailView } from "@/components/collection-detail-view";
import { getCollectible } from "@/lib/catalog/collections";
import { isCollectionKind } from "@/lib/catalog/kinds";
import { CatalogError } from "@/lib/catalog/upstream";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import { spText } from "@/lib/params";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { kind, id: rawId } = await params;
  if (!isCollectionKind(kind)) return { title: "收藏品未找到" };
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) return { title: "收藏品未找到" };
  const sp = await searchParams;
  const region = await resolveServerRegion(spText(sp, "region"));
  const item = await getCollectible(region, kind, id).catch(() => null);
  if (!item) return { title: `收藏品 #${id}` };
  const name = item.name || item.detail?.name || `#${id}`;
  const description = `${item.label} #${item.id}${item.detail?.genre ? ` · ${item.detail.genre}` : ""}`;
  return {
    title: name,
    description,
    openGraph: { title: name, description, type: "website" },
  };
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
      <CollectionDetailView item={item} region={region} />
    </div>
  );
}
