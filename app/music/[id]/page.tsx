import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/json-ld";
import { MusicDetailView } from "@/components/music-detail-view";
import { getSong } from "@/lib/catalog/music";
import { CatalogError } from "@/lib/catalog/upstream";
import { regionLabel } from "@/lib/catalog/regions";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import { spText } from "@/lib/params";
import { breadcrumbJsonLd, buildPageMetadata, songJsonLd } from "@/lib/seo";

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
  const sp = await searchParams;
  const region = await resolveServerRegion(spText(sp, "region"));
  if (!Number.isFinite(id)) {
    return buildPageMetadata({
      title: "乐曲未找到 · 舞萌DX",
      description: "未找到对应的舞萌DX 乐曲信息。",
      path: `/music/${rawId}`,
      noIndex: true,
    });
  }
  const song = await getSong(region, id).catch(() => null);
  if (!song) {
    return buildPageMetadata({
      title: `乐曲 #${id} · 舞萌DX`,
      description: "未找到对应的舞萌DX 乐曲信息。",
      path: `/music/${rawId}`,
      noIndex: true,
    });
  }
  const metaParts: string[] = [];
  if (song.genre) metaParts.push(song.genre);
  if (song.versionTitle) metaParts.push(song.versionTitle);
  if (song.bpm) metaParts.push(`BPM ${song.bpm}`);
  if (song.maxConstant != null) metaParts.push(`最高定数 ${song.maxConstant.toFixed(1)}`);
  if (song.aliases.length > 0) metaParts.push(`别名：${song.aliases.slice(0, 3).join(" / ")}`);
  return buildPageMetadata({
    title: `${song.title}${song.artist ? ` - ${song.artist}` : ""} · 舞萌DX 乐曲`,
    description: `舞萌DX 乐曲「${song.title}」${song.artist ? `（${song.artist}）` : ""}${metaParts.length > 0 ? ` — ${metaParts.join(" · ")}` : ""}，查看全难度定数、谱面物量与曲绘。`,
    image: song.jacketUrl,
    twitterCard: "summary",
    path: `/music/${song.musicId}`,
    keywords: [song.title, ...(song.artist ? [song.artist] : []), ...song.aliases.slice(0, 5)],
  });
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
      <JsonLd data={songJsonLd(song)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "首页", path: "/" },
          { name: "舞萌DX 乐曲查询", path: "/music" },
          { name: song.title, path: `/music/${song.musicId}` },
        ])}
      />
      <MusicDetailView song={song} region={region} />
    </div>
  );
}
