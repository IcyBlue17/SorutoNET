import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { MusicDetailView } from "@/components/music-detail-view";
import { getSong } from "@/lib/catalog/music";
import { CatalogError } from "@/lib/catalog/upstream";
import { regionLabel } from "@/lib/catalog/regions";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import { spText } from "@/lib/params";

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
  if (!Number.isFinite(id)) return { title: "乐曲未找到" };
  const sp = await searchParams;
  const region = await resolveServerRegion(spText(sp, "region"));
  const song = await getSong(region, id).catch(() => null);
  if (!song) return { title: `乐曲 #${id}` };
  const title = song.artist ? `${song.title} — ${song.artist}` : song.title;
  const description = `${song.title}${song.artist ? ` / ${song.artist}` : ""} — 舞萌 DX 乐曲信息`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default async function MusicDetailPage({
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

  const song = await getSong(region, id).catch((error: unknown) => {
    if (error instanceof CatalogError && error.status === 404) notFound();
    throw error;
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8 sm:px-6">
      <Link
        href="/music"
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        返回乐曲查询（{regionLabel(region)}）
      </Link>
      <MusicDetailView song={song} region={region} />
    </div>
  );
}
