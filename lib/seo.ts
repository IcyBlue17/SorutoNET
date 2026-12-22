import type { Metadata } from "next";

import type { SongDetail } from "@/lib/catalog/types";

export const SITE_URL = "https://maimaidx.app";
export const SITE_NAME = "SorutoNET";
export const SITE_DEFAULT_TITLE = "舞萌DX 收藏品查询 · SorutoNET";
export const SITE_DESCRIPTION =
  "SorutoNET — 舞萌DX（maimai DX）国服与国际服收藏品（头像、姓名框、背景框、称号、旅行伙伴、搭档）、乐曲定数谱面、地图与功能票在线查询平台，支持玩家名片 Badge SVG 生成。";
export const SITE_KEYWORDS: string[] = [
  "舞萌DX",
  "舞萌",
  "maimai DX",
  "maimai",
  "SorutoNET",
  "舞萌收藏品查询",
  "舞萌乐曲查询",
  "舞萌定数",
  "舞萌谱面",
  "头像",
  "姓名框",
  "背景框",
  "称号",
  "旅行伙伴",
  "搭档",
  "KALEIDXSCOPE",
  "舞萌名片",
  "国服",
  "国际服",
  "SDGB",
  "SDGA",
];

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string | null;
  twitterCard?: "summary" | "summary_large_image";
  noIndex?: boolean;
  absoluteTitle?: boolean;
}

export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const fullTitle = input.absoluteTitle ? input.title : `${input.title} · ${SITE_NAME}`;
  const keywords = input.keywords?.length
    ? Array.from(new Set([...input.keywords, ...SITE_KEYWORDS]))
    : undefined;
  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: input.path },
    openGraph: {
      title: fullTitle,
      description: input.description,
      url: input.path,
      siteName: SITE_NAME,
      locale: "zh_CN",
      type: "website",
      ...(input.image ? { images: [{ url: input.image, alt: input.title }] } : {}),
    },
    twitter: {
      card: input.twitterCard ?? (input.image ? "summary" : "summary_large_image"),
      title: fullTitle,
      description: input.description,
      ...(input.image ? { images: [input.image] } : {}),
    },
    ...(input.noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "SorutoNET — 舞萌DX 收藏品与乐曲查询",
    alternateName: ["SorutoNET", "舞萌DX 收藏品查询", "maimai DX Catalog"],
    url: SITE_URL,
    inLanguage: "zh-CN",
    description: SITE_DESCRIPTION,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export function songJsonLd(song: SongDetail): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    name: song.title,
    ...(song.aliases.length > 0 ? { alternateName: song.aliases.slice(0, 10) } : {}),
    ...(song.artist ? { byArtist: { "@type": "MusicGroup", name: song.artist } } : {}),
    ...(song.genre ? { genre: song.genre } : {}),
    ...(song.jacketUrl ? { image: song.jacketUrl } : {}),
    url: `${SITE_URL}/music/${song.musicId}`,
    inLanguage: "ja",
  };
}

export function collectibleJsonLd(
  item: {
    id: number;
    name: string;
    label: string;
    imageUrl: string | null;
    detail?: { name?: string; genre?: string; normText?: string } | null;
  },
  path: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: item.name || item.detail?.name || `#${item.id}`,
    description: `舞萌DX ${item.label} #${item.id}${item.detail?.genre ? ` · ${item.detail.genre}` : ""}${item.detail?.normText ? ` · ${item.detail.normText}` : ""}`,
    ...(item.imageUrl ? { image: item.imageUrl } : {}),
    url: `${SITE_URL}${path}`,
  };
}
