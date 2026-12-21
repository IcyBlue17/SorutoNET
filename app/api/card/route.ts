import { readFile } from "node:fs/promises";
import path from "node:path";

import { parse, type Font, type Glyph } from "opentype.js";

import { getCollectible } from "@/lib/catalog/collections";
import { parseRegion } from "@/lib/catalog/regions";
import { defaultFrameBackgroundUrl } from "@/lib/catalog/upstream";
import { renderTitlePng } from "@/lib/title/render";
import type { RegionId } from "@/lib/catalog/types";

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

type CardStyle = 1 | 2;

const INTL_RATING_THRESHOLDS = [
  16750, 16500, 16250, 16000, 15750, 15500, 15250, 15000, 14750, 14500, 14250, 14000, 13000,
  12000, 10000, 7000, 4000, 2000, 1000, 0,
] as const;
const INTL_CLASS_OVERRIDES = new Set([25]);
const INTL_DANI_OVERRIDES = new Set([0]);

const textCache = new Map<string, Promise<string | null>>();
const localCache = new Map<string, Promise<string>>();
const localFileCache = new Map<string, Promise<string>>();
const rawAssetCache = new Map<string, Promise<Buffer>>();
const fontCache = new Map<string, Promise<Font>>();

type CardFonts = {
  r: Font;
  maru: Font;
  liberation: Font;
};

type ResolvedGlyph = {
  font: Font;
  glyph: Glyph;
};

interface Patch {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

// Geometry ported verbatim from PRiSMKit's GameUI / PlayerCard implementation:
// every rect below is the game's `UI_UserInformation` prefab RectTransform resolved to the
// 1080 × 464.06 upper-monitor canvas.
const NAME_BOX = { left: 148.5, top: 77.03, width: 175, height: 36 } as const;
const RATING_RECT = { left: 139, top: 35.33, width: 176, height: 40 } as const;
const BAND_RECT = { left: 139, top: 70.03, width: 276, height: 48 } as const;

// TMP face metrics shared by the game's card fonts: PointSize 33 with ascent 29.04 / descent
// -3.96 (Morisawa R), PointSize 32 with 28.16 / -3.84 (ShinGo DB) and PointSize 38 with
// 33.44 / -4.56 (NewRodin) all place the baseline exactly 0.38 em below the midline centre.
const MIDLINE_TO_BASELINE = (29.04 - 3.96) / 2 / 33;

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

function fmt(value: number): string {
  return Number(value.toFixed(4)).toString();
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseCardStyle(params: URLSearchParams): CardStyle {
  const raw = params.get("style") ?? params.get("样式");
  return raw === "2" ? 2 : 1;
}

function intlRatingThreshold(rating: number): number {
  for (const threshold of INTL_RATING_THRESHOLDS) {
    if (rating >= threshold) return threshold;
  }
  return 0;
}

function ratingPlateIndex(rating: number): number {
  for (const [floor, index] of RATING_PLATES) {
    if (rating >= floor) return index;
  }
  return 1;
}

function rawAsset(rel: string): Promise<Buffer> {
  let pending = rawAssetCache.get(rel);
  if (!pending) {
    pending = readFile(path.join(process.cwd(), "public", "card-assets", rel));
    rawAssetCache.set(rel, pending);
  }
  return pending;
}

async function localAsset(rel: string): Promise<string> {
  let pending = localCache.get(rel);
  if (!pending) {
    pending = rawAsset(rel).then((buffer) => `data:image/png;base64,${buffer.toString("base64")}`);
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
  let pending = textCache.get(url);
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
    textCache.set(url, pending);
  }
  return pending;
}

function loadFont(rel: string): Promise<Font> {
  let pending = fontCache.get(rel);
  if (!pending) {
    pending = rawAsset(rel).then((buffer) => {
      const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
      return parse(arrayBuffer);
    });
    fontCache.set(rel, pending);
  }
  return pending;
}

async function loadCardFonts(): Promise<CardFonts> {
  const [r, maru, liberation] = await Promise.all([
    loadFont("fonts/GameShinGoR.ttf"),
    loadFont("fonts/GameMaruGothicDB.ttf"),
    loadFont("fonts/LiberationSans.ttf"),
  ]);
  return { r, maru, liberation };
}

// TMP fallback chain used by `TMP_Name` / `TMP_Title`: MorisawaUDShinGoGB2022-SC-R SDF has
// only CJK/kana; its fallback table points at SEGA_MaruGothicDB SDF (ASCII, fullwidth, symbols).
function resolveGlyph(rune: number, fonts: CardFonts): ResolvedGlyph | null {
  const char = String.fromCodePoint(rune);
  for (const font of [fonts.r, fonts.maru, fonts.liberation]) {
    const index = font.charToGlyphIndex(char);
    if (index !== 0) {
      return { font, glyph: font.glyphs.get(index) };
    }
  }
  return null;
}

function glyphAdvance(resolved: ResolvedGlyph, fontSize: number): number {
  return ((resolved.glyph.advanceWidth ?? 0) * fontSize) / resolved.font.unitsPerEm;
}

// The cabinet's player ID is entered through the fullwidth character set (Ａ–Ｚ, ａ–ｚ, ０–９,
// U+3000, symbols), and TMP lays it out with the prefab's primary Morisawa R face and its
// SEGA_MaruGothicDB fallback. Normalize halfwidth input from the API to those fullwidth forms so
// ASCII IDs render with the same 1 em cells as the machine.
function normalizePlayerName(name: string): string {
  let out = "";
  for (const ch of name) {
    const rune = ch.codePointAt(0) ?? 0;
    if (rune >= 0x21 && rune <= 0x7e) {
      out += String.fromCodePoint(rune + 0xfee0);
    } else if (rune === 0x20) {
      out += "\u3000";
    } else {
      out += ch;
    }
  }
  return out;
}

function measureNameWidth(name: string, fontSize: number, fonts: CardFonts): number {
  if (!name) return 0;
  let total = 0;
  for (const ch of name) {
    const rune = ch.codePointAt(0) ?? 0;
    const resolved = resolveGlyph(rune, fonts);
    if (resolved) total += glyphAdvance(resolved, fontSize);
  }
  return total;
}

function fitNameSize(name: string, fonts: CardFonts): number {
  const maxSize = 30;
  const minSize = 18;
  if (!name) return maxSize;
  const width = measureNameWidth(name, maxSize, fonts);
  if (width <= NAME_BOX.width) return maxSize;
  return Math.max(minSize, Math.min(maxSize, (maxSize * NAME_BOX.width) / width));
}

function renderName(name: string, fonts: CardFonts): string {
  if (!name) return "";
  const fontSize = fitNameSize(name, fonts);
  const centerY = NAME_BOX.height / 2;
  const baselineY = NAME_BOX.top + centerY + fontSize * MIDLINE_TO_BASELINE;
  let x = NAME_BOX.left;
  const parts: string[] = [];
  for (const ch of name) {
    const rune = ch.codePointAt(0) ?? 0;
    const resolved = resolveGlyph(rune, fonts);
    if (!resolved) continue;
    parts.push(resolved.glyph.getPath(x, baselineY, fontSize).toPathData(3));
    x += glyphAdvance(resolved, fontSize);
  }
  if (parts.length === 0) return "";
  return `<g clip-path="url(#nameClip)"><path d="${parts.join("")}" fill="#000000" fill-rule="nonzero"/></g>`;
}

// `IMG_Bg` (`UI_UPE_Name_Base_01`, 32 × 44) sliced by the game's Unity Image and drawn under
// its `Outline`: #9E9E9E at ±1 px, then the white face. Matches PRiSMKit `_NameBandPainter`.
function bandPatches(): Patch[] {
  const src = { w: 32, h: 44, l: 14, t: 21, r: 18, b: 23 };
  const s = 1;
  const trim = 2;
  const bl = src.l * s;
  const bt = src.t * s;
  const br = src.r * s;
  const bb = src.b * s;
  const l = trim * s;
  const t = trim * s;
  const r = BAND_RECT.width - trim * s;
  const b = BAND_RECT.height - trim * s;
  const o = 0.5 * s;
  const raw: Array<[number, number, number, number, number, number, number, number]> = [
    [0, 0, src.l, src.t, l, t, l + bl + o, t + bt + o],
    [src.r, 0, src.w, src.t, r - br - o, t, r, t + bt + o],
    [0, src.b, src.l, src.h, l, b - bb - o, l + bl + o, b],
    [src.r, src.b, src.w, src.h, r - br - o, b - bb - o, r, b],
    [src.l, 0, src.r, src.t, l + bl, t, r - br, t + bt + o],
    [src.l, src.b, src.r, src.h, l + bl, b - bb - o, r - br, b],
    [0, src.t, src.l, src.b, l, t + bt, l + bl + o, b - bb],
    [src.r, src.t, src.w, src.b, r - br, t + bt, r, b - bb],
    [src.l, src.t, src.r, src.b, l + bl, t + bt, r - br, b - bb],
  ];
  return raw
    .map(([sx, sy, sx2, sy2, x, y, x2, y2]) => ({
      sx,
      sy,
      sw: sx2 - sx,
      sh: sy2 - sy,
      x,
      y,
      w: x2 - x,
      h: y2 - y,
    }))
    .filter((p) => p.w > 0 && p.h > 0 && p.sw > 0 && p.sh > 0);
}

function renderNameBand(whiteUri: string, greyUri: string): string {
  const patches = bandPatches();
  const pass = (uri: string, dx: number, dy: number): string =>
    patches
      .map(
        (p) =>
          `<svg x="${fmt(p.x + dx)}" y="${fmt(p.y + dy)}" width="${fmt(p.w)}" height="${fmt(p.h)}" ` +
          `viewBox="${fmt(p.sx)} ${fmt(p.sy)} ${fmt(p.sw)} ${fmt(p.sh)}" preserveAspectRatio="none" overflow="hidden">` +
          `<image href="${uri}" x="0" y="0" width="32" height="44"/></svg>`,
      )
      .join("");
  const shifts: Array<[number, number]> = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  return `<g transform="translate(${fmt(BAND_RECT.left)} ${fmt(BAND_RECT.top)})">${shifts
    .map(([dx, dy]) => pass(greyUri, dx, dy))
    .join("")}${pass(whiteUri, 0, 0)}</g>`;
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
  return `<image href="${href}" x="${fmt(x)}" y="${fmt(y)}" width="${fmt(width)}" height="${fmt(height)}" preserveAspectRatio="${preserve}"/>`;
}

const RATING_DIGIT_CHARS = "0123456789+-,.%";

// `RatingPlate` — NUM_Rateing's five 34 × 40 `UI_CMN_Num_26p_*` frames at counter scale 0.7,
// frame scale 0.7, graphic colour #FFCB01, and Outline #343434 at ±1 local unit.
function renderRatingDigits(rating: number, goldUris: string[], outlineUris: string[]): string {
  const digits = String(Math.max(0, Math.min(99999, rating))).padStart(5, " ");
  const cells: Array<[number, number]> = [];
  for (let i = 0; i < 5 && i < digits.length; i++) {
    const index = RATING_DIGIT_CHARS.indexOf(digits[i]);
    if (index >= 0 && index < 10) cells.push([i, index]);
  }
  if (cells.length === 0) return "";
  const counterScale = 0.7;
  const frameScale = 0.7;
  const frameCenters = [0, 20.5, 41.5, 63, 84];
  const width = 34 * frameScale * counterScale;
  const height = 40 * frameScale * counterScale;
  const centerX = RATING_RECT.left + 94;
  const centerY = RATING_RECT.top + 20;
  const outlineDistance = 1 * counterScale;
  const rect = (cell: number) => ({
    x: centerX + frameCenters[cell] * counterScale - width / 2,
    y: centerY - height / 2,
  });
  const parts: string[] = [];
  const shifts: Array<[number, number]> = [
    [outlineDistance, outlineDistance],
    [outlineDistance, -outlineDistance],
    [-outlineDistance, outlineDistance],
    [-outlineDistance, -outlineDistance],
  ];
  for (const [dx, dy] of shifts) {
    for (const [cell, index] of cells) {
      const r = rect(cell);
      parts.push(imageTag(outlineUris[index], r.x + dx, r.y + dy, width, height));
    }
  }
  for (const [cell, index] of cells) {
    const r = rect(cell);
    parts.push(imageTag(goldUris[index], r.x, r.y, width, height));
  }
  return parts.join("");
}

function renderIntlRatingDigits(
  rating: number,
  goldUris: string[],
  outlineUris: string[],
  plateLeft: number,
  plateTop: number,
  plateWidth: number,
  plateHeight: number,
  srcHeight: number,
): string {
  const digits = String(Math.max(0, Math.min(99999, rating))).padStart(5, " ");
  const cells: Array<[number, number]> = [];
  for (let i = 0; i < 5 && i < digits.length; i++) {
    const index = RATING_DIGIT_CHARS.indexOf(digits[i]);
    if (index >= 0 && index < 10) cells.push([i, index]);
  }
  if (cells.length === 0) return "";
  const cellCenters = [337, 390, 443, 495, 548];
  const scaleX = plateWidth / 664;
  const scaleY = plateHeight / srcHeight;
  const digitHeight = ((76 * plateHeight) / srcHeight) * 0.92;
  const digitWidth = digitHeight * (34 / 40);
  const outlineDistance = 0.7;
  const rect = (cell: number) => ({
    x: plateLeft + cellCenters[cell] * scaleX - digitWidth / 2,
    y: plateTop + (srcHeight / 2) * scaleY - digitHeight / 2,
  });
  const parts: string[] = [];
  const shifts: Array<[number, number]> = [
    [outlineDistance, outlineDistance],
    [outlineDistance, -outlineDistance],
    [-outlineDistance, outlineDistance],
    [-outlineDistance, -outlineDistance],
  ];
  for (const [dx, dy] of shifts) {
    for (const [cell, index] of cells) {
      const r = rect(cell);
      parts.push(imageTag(outlineUris[index], r.x + dx, r.y + dy, digitWidth, digitHeight));
    }
  }
  for (const [cell, index] of cells) {
    const r = rect(cell);
    parts.push(imageTag(goldUris[index], r.x, r.y, digitWidth, digitHeight));
  }
  return parts.join("");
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

async function renderCard(params: URLSearchParams): Promise<string> {
  const region = parseRegion(params.get("region"));
  const rawName = (params.get("name") || "Player").trim().slice(0, 20) || "Player";
  const name = normalizePlayerName(rawName);
  const rating = clampInt(params.get("rating"), 0, 99999, 0);
  const iconId = clampInt(params.get("icon"), 0, 999999, 1);
  const plateId = clampInt(params.get("plate") ?? params.get("nameplate"), 0, 999999, 1);
  const frameId = clampInt(params.get("frame"), 0, 999999, 1);
  const titleId = clampInt(params.get("title") ?? params.get("trophy"), 0, 999999, 1);
  const classRank = optionalInt(params.get("class"), 0, 25);
  const dan = optionalInt(params.get("dan") ?? params.get("course"), 0, 23);
  const style = parseCardStyle(params);

  const intlThreshold = style === 1 ? intlRatingThreshold(rating) : 0;
  const intlSrcHeight = intlThreshold >= 14000 ? 130 : 128;
  const intlPlateWidth = RATING_RECT.width;
  const intlPlateHeight = (intlPlateWidth * intlSrcHeight) / 664;
  const intlPlateLeft = RATING_RECT.left;
  const intlPlateTop = RATING_RECT.top + (RATING_RECT.height - intlPlateHeight) / 2;

  const [icon, plate, frame, title] = await Promise.all([
    safeCollectible(region, "icon", iconId),
    safeCollectible(region, "plate", plateId),
    safeCollectible(region, "frame", frameId),
    safeCollectible(region, "title", titleId),
  ]);

  const useDefaultFrame = frameId === 0 || frameId === 1 || !frame || frame.id === 0 || frame.id === 1;
  const defaultFrameUri = fetchImageDataUri(defaultFrameBackgroundUrl()).then(
    (uri) => uri ?? localFile("kira-frames/default.webp"),
  );
  const [frameUri, plateUri, iconUri, ratingPlate, bandWhite, bandGrey, goldUris, outlineUris, fonts] =
    await Promise.all([
      useDefaultFrame
        ? defaultFrameUri
        : fetchImageDataUri(frame.imageUrl).then((uri) => uri ?? defaultFrameUri),
      fetchImageDataUri(plate?.imageUrl),
      fetchImageDataUri(icon?.imageUrl),
      localAsset(
        style === 1
          ? `intl/rate/${intlThreshold}.png`
          : `rate/UI_CMN_DXRating_S_${pad2(ratingPlateIndex(rating))}.png`,
      ),
      localAsset("name/UI_UPE_Name_Base_01.png"),
      localAsset("name/UI_UPE_Name_Base_01_grey.png"),
      Promise.all(Array.from({ length: 10 }, (_, index) => localAsset(`num/gold/${index}.png`))),
      Promise.all(Array.from({ length: 10 }, (_, index) => localAsset(`num/outline/${index}.png`))),
      loadCardFonts(),
    ]);

  const classUri =
    classRank !== null
      ? await localAsset(
          style === 1 && INTL_CLASS_OVERRIDES.has(classRank)
            ? `intl/class/UI_CMN_Class_S_${pad2(classRank)}.png`
            : `class/UI_CMN_Class_S_${pad2(classRank)}.png`,
        )
      : null;
  const danUri =
    dan !== null
      ? await localAsset(
          style === 1 && INTL_DANI_OVERRIDES.has(dan)
            ? `intl/dani/UI_DNM_DaniPlate_${pad2(dan)}.png`
            : `dani/UI_DNM_DaniPlate_${pad2(dan)}.png`,
        )
      : null;

  const titleText = title?.name || "新人出道";
  const nameSvg = renderName(name, fonts);
  const titleUri = `data:image/png;base64,${renderTitlePng(titleText, title?.rarity ?? "normal", region).toString("base64")}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${Math.round(HEIGHT)}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img">
<title>${escapeXml(rawName)} — DX Rating ${rating}</title>
<defs>
  <clipPath id="card"><rect width="${WIDTH}" height="${HEIGHT}" rx="24"/></clipPath>
  <clipPath id="nameClip"><rect x="${NAME_BOX.left}" y="${NAME_BOX.top}" width="${NAME_BOX.width}" height="${NAME_BOX.height}"/></clipPath>
</defs>
<g clip-path="url(#card)">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#ececf1"/>
  ${imageTag(frameUri, 0, FRAME_Y, WIDTH, 452)}
  ${imageTag(plateUri, 30, 32.03, 720, 116)}
  ${imageTag(iconUri, 38.6, 39.33, 100, 100)}
  ${renderNameBand(bandWhite, bandGrey)}
  ${nameSvg}
  ${
    style === 1
      ? `${imageTag(ratingPlate, intlPlateLeft, intlPlateTop, intlPlateWidth, intlPlateHeight)}
  ${renderIntlRatingDigits(rating, goldUris, outlineUris, intlPlateLeft, intlPlateTop, intlPlateWidth, intlPlateHeight, intlSrcHeight)}`
      : `${imageTag(ratingPlate, RATING_RECT.left, RATING_RECT.top, RATING_RECT.width, RATING_RECT.height)}
  ${renderRatingDigits(rating, goldUris, outlineUris)}`
  }
  ${imageTag(titleUri, 138, 112.73, 276, 36)}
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
