import { readFile } from "node:fs/promises";
import path from "node:path";

import { getCollectible } from "@/lib/catalog/collections";
import { parseRegion } from "@/lib/catalog/regions";
import { defaultFrameBackgroundUrl } from "@/lib/catalog/upstream";
import type { RegionId, TitleRarity } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";

const WIDTH = 1080;
const HEIGHT = 464.06;
const FRAME_Y = 6.03;

const RATING_PLATES: ReadonlyArray<[number, number]> = [
  [15000, 11],
  [14500, 10],
  [14000, 9],
  [13000, 8],
  [12000, 7],
  [10000, 6],
  [7000, 5],
  [4000, 4],
  [2000, 3],
  [1000, 2],
  [0, 1],
];

const TITLE_RIBBONS: Record<TitleRarity, string> = {
  normal: "Normal",
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  rainbow: "Rainbow",
};

const imageCache = new Map<string, Promise<string | null>>();
const localCache = new Map<string, Promise<string>>();
const localFileCache = new Map<string, Promise<string>>();

function clampInt(value: string | null, min: number, max: number, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function optionalInt(value: string | null, min: number, max: number): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function ratingPlateIndex(rating: number): number {
  for (const [floor, index] of RATING_PLATES) {
    if (rating >= floor) return index;
  }
  return 1;
}

async function localAsset(rel: string): Promise<string> {
  let pending = localCache.get(rel);
  if (!pending) {
    pending = readFile(path.join(process.cwd(), "public", "card-assets", rel)).then(
      (buffer) => `data:image/png;base64,${buffer.toString("base64")}`,
    );
    localCache.set(rel, pending);
  }
  return pending;
}

async function localFile(rel: string): Promise<string> {
  let pending = localFileCache.get(rel);
  if (!pending) {
    pending = readFile(path.join(process.cwd(), "public", rel)).then(
      (buffer) => `data:image/webp;base64,${buffer.toString("base64")}`,
    );
    localFileCache.set(rel, pending);
  }
  return pending;
}

function fetchImageDataUri(url: string | null | undefined): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  let pending = imageCache.get(url);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(url, { next: { revalidate: 86_400 } });
        if (!response.ok) return null;
        const type = response.headers.get("content-type")?.split(";")[0] || "image/webp";
        const buffer = Buffer.from(await response.arrayBuffer());
        return `data:${type};base64,${buffer.toString("base64")}`;
      } catch {
        return null;
      }
    })();
    imageCache.set(url, pending);
  }
  return pending;
}

async function safeCollectible(region: RegionId, kind: string, id: number) {
  try {
    return await getCollectible(region, kind, id);
  } catch {
    if (id !== 1) {
      try {
        return await getCollectible(region, kind, 1);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function fitNameSize(name: string, maxWidth: number): number {
  if (!name) return 30;
  let units = 0;
  for (const ch of name) {
    const code = ch.codePointAt(0) ?? 0;
    units +=
      ch === " "
        ? 0.5
        : code >= 0x2e80 && code <= 0x9fff
          ? 1
          : 0.56;
  }
  const widthAtMax = Math.max(units, 0.01) * 30;
  return widthAtMax <= maxWidth ? 30 : Math.max(18, (30 * maxWidth) / widthAtMax);
}

function truncateToWidth(text: string, maxWidth: number, fontSize: number): string {
  const chars = [...text];
  let width = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const code = ch.codePointAt(0) ?? 0;
    width += ch === " " ? fontSize * 0.5 : code >= 0x2e80 && code <= 0x9fff ? fontSize : fontSize * 0.56;
    if (width > maxWidth) {
      return `${chars.slice(0, Math.max(0, i)).join("")}…`;
    }
  }
  return text;
}

function imageTag(
  href: string | null,
  x: number,
  y: number,
  width: number,
  height: number,
  preserve = "none",
): string {
  if (!href) return "";
  return `<image href="${href}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${preserve}"/>`;
}

function buildRatingDigits(rating: number): string {
  const digits = String(Math.max(0, Math.min(99999, rating))).padStart(5, " ");
  const centers = [0, 20.5, 41.5, 63, 84];
  const parts: string[] = [];
  for (let i = 0; i < 5; i++) {
    const ch = digits[i];
    if (!ch || ch === " ") continue;
    const cx = 139 + 94 + centers[i] * 0.7;
    const cy = 35.33 + 20;
    parts.push(
      `<text x="${cx.toFixed(2)}" y="${cy.toFixed(2)}" text-anchor="middle" dominant-baseline="central" ` +
        `font-family="'Arial Black', 'Helvetica Neue', Arial, sans-serif" font-size="19.6" font-weight="900" ` +
        `fill="url(#digitGold)" stroke="#343434" stroke-width="1.5" stroke-linejoin="round" paint-order="stroke">${ch}</text>`,
    );
  }
  return parts.join("");
}

async function renderCard(params: URLSearchParams): Promise<string> {
  const region = parseRegion(params.get("region"));
  const name = (params.get("name") || "Player").trim().slice(0, 20) || "Player";
  const rating = clampInt(params.get("rating"), 0, 99999, 0);
  const iconId = clampInt(params.get("icon"), 0, 999999, 1);
  const plateId = clampInt(params.get("plate") ?? params.get("nameplate"), 0, 999999, 1);
  const frameId = clampInt(params.get("frame"), 0, 999999, 1);
  const titleId = clampInt(params.get("title") ?? params.get("trophy"), 0, 999999, 1);
  const classRank = optionalInt(params.get("class"), 0, 25);
  const dan = optionalInt(params.get("dan") ?? params.get("course"), 0, 23);

  const [icon, plate, frame, title] = await Promise.all([
    safeCollectible(region, "icon", iconId),
    safeCollectible(region, "plate", plateId),
    safeCollectible(region, "frame", frameId),
    safeCollectible(region, "title", titleId),
  ]);

  const useDefaultFrame =
    frameId === 0 || frameId === 1 || !frame || frame.id === 0 || frame.id === 1;
  const defaultFrameUri = fetchImageDataUri(defaultFrameBackgroundUrl()).then(
    (uri) => uri ?? localFile("kira-frames/default.webp"),
  );
  const [frameUri, plateUri, iconUri, ratingPlate, titleRibbon] = await Promise.all([
    useDefaultFrame
      ? defaultFrameUri
      : fetchImageDataUri(frame.imageUrl).then((uri) => uri ?? defaultFrameUri),
    fetchImageDataUri(plate?.imageUrl),
    fetchImageDataUri(icon?.imageUrl),
    localAsset(`rate/UI_CMN_DXRating_S_${pad2(ratingPlateIndex(rating))}.png`),
    localAsset(`title/UI_CMN_Shougou_${TITLE_RIBBONS[title?.rarity ?? "normal"]}.png`),
  ]);

  const classUri =
    classRank !== null ? await localAsset(`class/UI_CMN_Class_S_${pad2(classRank)}.png`) : null;
  const danUri =
    dan !== null ? await localAsset(`dani/UI_DNM_DaniPlate_${pad2(dan)}.png`) : null;

  const titleText = truncateToWidth(title?.name || "新人出道", 252, 14);
  const nameSize = fitNameSize(name, 175);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${Math.round(HEIGHT)}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img">
<title>${escapeXml(name)} — DX Rating ${rating}</title>
<defs>
  <clipPath id="card"><rect width="${WIDTH}" height="${HEIGHT}" rx="24"/></clipPath>
  <clipPath id="nameClip"><rect x="148.5" y="77.03" width="175" height="36"/></clipPath>
  <clipPath id="titleClip"><rect x="150.5" y="111.73" width="255" height="33"/></clipPath>
  <linearGradient id="digitGold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFDE0"/>
    <stop offset="0.5" stop-color="#FFE45C"/>
    <stop offset="1" stop-color="#F5B91C"/>
  </linearGradient>
</defs>
<g clip-path="url(#card)">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#ececf1"/>
  ${imageTag(frameUri, 0, FRAME_Y, WIDTH, 452)}
  ${imageTag(plateUri, 30, 32.03, 720, 116)}
  ${imageTag(iconUri, 38.6, 39.33, 100, 100)}
  <rect x="139" y="70.03" width="276" height="48" rx="4" fill="#ffffff" stroke="#9e9e9e" stroke-width="2"/>
  <g clip-path="url(#nameClip)">
    <text x="148.5" y="${(77.03 + 18).toFixed(2)}" dominant-baseline="central" font-family="'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif" font-size="${nameSize.toFixed(2)}" font-weight="500" fill="#000000">${escapeXml(name)}</text>
  </g>
  ${imageTag(ratingPlate, 139, 35.33, 176, 40)}
  ${buildRatingDigits(rating)}
  ${imageTag(titleRibbon, 138, 112.73, 276, 36)}
  <g clip-path="url(#titleClip)">
    <text x="278" y="129.23" text-anchor="middle" dominant-baseline="central" font-family="'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif" font-size="14" font-weight="500" fill="#ffffff" stroke="#000000" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">${escapeXml(titleText)}</text>
  </g>
  ${imageTag(classUri, 309.6, 10.89, 114.8, 68.88)}
  ${imageTag(danUri, 325.08, 74.31, 85.84, 39.44)}
</g>
</svg>`;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const svg = await renderCard(params);
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="464"><rect width="1080" height="464" fill="#ececf1"/><text x="540" y="232" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#555">card unavailable</text></svg>`,
      {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=60",
        },
      },
    );
  }
}
