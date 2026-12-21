import { readFileSync } from "node:fs";
import path from "node:path";
import { deflateSync, inflateSync } from "node:zlib";

import sharp from "sharp";

import type { RegionId, TitleRarity } from "@/lib/catalog/types";

/**
 * Title renderer.
 *
 * The game draws card titles with a 276×36 `UI_CMN_Shougou_*` ribbon sprite and a
 * TextMeshPro SDF label (MorisawaUDShinGoGB2022-SC-R SDF with SEGA_MaruGothicDB SDF
 * fallback in sdgb, SEGA_MaruGothicDB SDF in sdga). Everything below mirrors the
 * game's prefab geometry, TMP text layout and the `TextMeshPro/Distance Field`
 * shader (`SDF_UpperMonitorTitle` material) using the raw atlas alpha bytes and
 * glyph tables extracted from `sharedassets0.assets`.
 *
 * Both labels are rasterized at `RASTER_SCALE`× the logical pixel density: layout,
 * mask and UV math stay in logical pixels while sampling and buffers use physical
 * pixels, so glyph edges get sub-pixel SDF transitions.
 */

export const TITLE_WIDTH = 276;
export const TITLE_HEIGHT = 36;

/** Physical pixels rendered per logical pixel for both title and name labels. */
const RASTER_SCALE = 3;

const TITLE_PIXEL_WIDTH = TITLE_WIDTH * RASTER_SCALE;
const TITLE_PIXEL_HEIGHT = TITLE_HEIGHT * RASTER_SCALE;

/** `IMG_Title` RectTransform. */
const RIBBON_X = 138;
const RIBBON_Y = 112.73126220703125;

/** `UI_Title` RectMask2D RectTransform. */
const MASK_LEFT = 150.5;
const MASK_TOP = 111.73125076293945;
const MASK_WIDTH = 255;
const MASK_HEIGHT = 33;

/** `UI_TitleBlock` centre after CustomTextScroll.ResetPosition() zeroes its anchoredPosition. */
const TITLE_CENTER_Y = 128.23125076293945;

// TMP_Title01 (`m_margin`, left/top/right/bottom) serialized on both card prefabs.
const TITLE_MARGIN_LEFT = 2.3692626953125;
const TITLE_MARGIN_RIGHT = 7.700164794921875;

const TITLE_FONT_SIZE = 14;
// Slightly thicken the white strokes while keeping the outer edge.
const TITLE_FACE_DILATE = 0.45;
const TITLE_OUTLINE_WIDTH = 0.385;
const TITLE_OUTLINE_SOFTNESS = 0;
const TITLE_GRADIENT_SCALE = 6;
const TITLE_SCALE_RATIO_A = 0.8149958848953247;
const TITLE_FACE_COLOR = [1, 1, 1, 1] as const;
const TITLE_OUTLINE_COLOR = [0, 0, 0, 1] as const;

// TMP 1.4.1 ShaderUtilities.GetPadding(): padding = min(1, faceDilate +
// outlineThickness + outlineSoftness) * _GradientScale + 1.25 (extraPadding is
// off on TMP_Title01, and the fallback material preserves these properties).
const TITLE_PADDING = (() => {
  const faceDilate = TITLE_FACE_DILATE * TITLE_SCALE_RATIO_A;
  const outlineThickness = TITLE_OUTLINE_WIDTH * TITLE_SCALE_RATIO_A;
  const outlineSoftness = TITLE_OUTLINE_SOFTNESS * TITLE_SCALE_RATIO_A;
  const uniform = Math.min(1, faceDilate + outlineThickness + outlineSoftness);
  return uniform * TITLE_GRADIENT_SCALE + 1.25;
})();

const RIBBON_FILES: Record<TitleRarity, string> = {
  normal: "UI_CMN_Shougou_Normal.png",
  bronze: "UI_CMN_Shougou_Bronze.png",
  silver: "UI_CMN_Shougou_Silver.png",
  gold: "UI_CMN_Shougou_Gold.png",
  rainbow: "UI_CMN_Shougou_Rainbow.png",
};

type FontKey = "morisawa" | "maru";

// sdgb's Morisawa SDF has CJK/kana and falls back to Maru for Latin/symbols;
// sdga ships only the Maru font asset.
const REGION_FONTS: Record<RegionId, FontKey[]> = {
  sdgb: ["morisawa", "maru"],
  sdga: ["maru"],
};

interface DecodedPng {
  width: number;
  height: number;
  channels: number;
  pixels: Uint8Array;
}

interface FontMeta {
  family: string;
  pointSize: number;
  scale: number;
  lineHeight: number;
  ascentLine: number;
  descentLine: number;
  atlasWidth: number;
  atlasHeight: number;
  atlasPadding: number;
  glyphs: Record<string, number[]>;
  characters: Record<string, number>;
}

interface LoadedFont {
  meta: FontMeta;
  /** Top-down 8-bit SDF alpha atlas (width × height). */
  atlas: Uint8Array;
}

interface GlyphRun {
  font: LoadedFont;
  scale: number;
  width: number;
  height: number;
  bearingX: number;
  bearingY: number;
  advance: number;
  offset: number;
  rectX: number;
  rectY: number;
  rectW: number;
  rectH: number;
  codePoint: number;
}

interface GlobalTitleCache {
  fonts?: Map<FontKey, LoadedFont>;
  ribbonPixels?: Map<TitleRarity, Promise<Buffer>>;
}

const globalCache = globalThis as unknown as { __sorutoTitleRenderer?: GlobalTitleCache };
const cache: GlobalTitleCache = (globalCache.__sorutoTitleRenderer ??= {});

function assetPath(...parts: string[]): string {
  return path.join(process.cwd(), "public", "card-assets", ...parts);
}

/* -------------------------------------------------------------------------- */
/* Decode grayscale SDF atlases and encode the rendered RGBA labels.            */
/* -------------------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array, start = 0, end = data.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function decodePng(buffer: Buffer): DecodedPng {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i++) {
    if (buffer[i] !== signature[i]) throw new Error("Invalid PNG signature");
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat: Buffer[] = [];
  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (type === "IHDR") {
      width = buffer.readUInt32BE(dataStart);
      height = buffer.readUInt32BE(dataStart + 4);
      bitDepth = buffer[dataStart + 8];
      colorType = buffer[dataStart + 9];
      interlace = buffer[dataStart + 12];
    } else if (type === "IDAT") {
      idat.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4;
  }

  if (bitDepth !== 8 || interlace !== 0) throw new Error("Unsupported PNG format");
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 6 ? 4 : 0;
  if (channels === 0) throw new Error(`Unsupported PNG color type ${colorType}`);

  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  if (raw.length < (stride + 1) * height) throw new Error("Truncated PNG data");
  const pixels = new Uint8Array(stride * height);
  const paeth = (a: number, b: number, c: number): number => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };

  let prevRow = 0;
  for (let y = 0; y < height; y++) {
    const src = y * (stride + 1);
    const filter = raw[src];
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const value = raw[src + 1 + x];
      const left = x >= channels ? pixels[row + x - channels] : 0;
      const up = y > 0 ? pixels[prevRow + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[prevRow + x - channels] : 0;
      let filtered: number;
      if (filter === 0) filtered = value;
      else if (filter === 1) filtered = value + left;
      else if (filter === 2) filtered = value + up;
      else if (filter === 3) filtered = value + ((left + up) >> 1);
      else if (filter === 4) filtered = value + paeth(left, up, upLeft);
      else throw new Error(`Unsupported PNG filter ${filter}`);
      pixels[row + x] = filtered & 0xff;
    }
    prevRow = row;
  }

  return { width, height, channels, pixels };
}

function pngChunk(type: string, data: Buffer): Buffer {
  const chunk = Buffer.allocUnsafe(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 4, "ascii");
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk, 4, 8 + data.length), 8 + data.length);
  return chunk;
}

function encodePngRgba(width: number, height: number, rgba: Uint8Array): Buffer {
  const stride = width * 4;
  const raw = Buffer.allocUnsafe((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

/* -------------------------------------------------------------------------- */
/* Game asset loading                                                          */
/* -------------------------------------------------------------------------- */

function loadFont(key: FontKey): LoadedFont {
  cache.fonts ??= new Map();
  const existing = cache.fonts.get(key);
  if (existing) return existing;

  const meta = JSON.parse(
    readFileSync(assetPath("title", "fonts", `${key}.json`), "utf8"),
  ) as FontMeta;
  const png = decodePng(readFileSync(assetPath("title", "fonts", `${key}.png`)));
  if (
    png.width !== meta.atlasWidth ||
    png.height !== meta.atlasHeight ||
    png.channels !== 1
  ) {
    throw new Error(`Invalid ${key} SDF atlas`);
  }
  const loaded: LoadedFont = { meta, atlas: png.pixels };
  cache.fonts.set(key, loaded);
  return loaded;
}

function loadRibbon(rarity: TitleRarity): Promise<Buffer> {
  cache.ribbonPixels ??= new Map();
  let pending = cache.ribbonPixels.get(rarity);
  if (!pending) {
    pending = sharp(assetPath("title", RIBBON_FILES[rarity]))
      .resize(TITLE_PIXEL_WIDTH, TITLE_PIXEL_HEIGHT, { kernel: sharp.kernel.linear })
      .ensureAlpha()
      .raw()
      .toBuffer();
    cache.ribbonPixels.set(rarity, pending);
  }
  return pending;
}

/* -------------------------------------------------------------------------- */
/* TMP layout + SDF shader                                                     */
/* -------------------------------------------------------------------------- */

function resolveGlyph(
  codePoint: number,
  fonts: LoadedFont[],
): { font: LoadedFont; glyph: number[]; codePoint: number } | null {
  for (const font of fonts) {
    const glyphIndex = font.meta.characters[String(codePoint)];
    if (glyphIndex === undefined) continue;
    const glyph = font.meta.glyphs[String(glyphIndex)];
    if (glyph) return { font, glyph, codePoint };
  }
  return null;
}

// TMP_FontAsset.ReadFontAssetDefinition() injects zero-width glyphs (0x200B /
// 0x2060) with zero advance; TMP_Settings.missingGlyphCharacter is 0 so any
// truly missing character is replaced with U+25A1 (found in the Maru fallback).
const TMP_MISSING_GLYPH = 0x25a1;

function resolveTmpGlyph(codePoint: number, fonts: LoadedFont[]) {
  if (codePoint === 0x200b || codePoint === 0x2060) {
    return { font: fonts[0], glyph: [0, 0, 0, 0, 0, 0, 0, 0, 0], codePoint };
  }
  return (
    resolveGlyph(codePoint, fonts) ??
    resolveGlyph(TMP_MISSING_GLYPH, fonts) ??
    resolveGlyph(0x20, fonts)
  );
}

function isWhitespace(codePoint: number): boolean {
  return (
    codePoint === 0x09 ||
    codePoint === 0x0a ||
    codePoint === 0x0b ||
    codePoint === 0x0c ||
    codePoint === 0x0d ||
    codePoint === 0x20 ||
    codePoint === 0x85 ||
    codePoint === 0xa0 ||
    codePoint === 0x1680 ||
    (codePoint >= 0x2000 && codePoint <= 0x200a) ||
    codePoint === 0x2028 ||
    codePoint === 0x2029 ||
    codePoint === 0x202f ||
    codePoint === 0x205f ||
    codePoint === 0x3000
  );
}

function resolveTitleFonts(region: RegionId): LoadedFont[] {
  return REGION_FONTS[region].map(loadFont);
}

function layoutTitle(text: string, fonts: LoadedFont[]) {
  const runs: GlyphRun[] = [];
  let xAdvance = 0;
  let renderedWidth = 0;
  let rawWidth = 0;
  let maxAscender = 0;
  let minDescender = 0;
  let hasMetrics = false;

  for (const character of text) {
    const codePoint = character.codePointAt(0) ?? 0;
    if (codePoint === 0x0a || codePoint === 0x0d) continue;
    const resolved = resolveTmpGlyph(codePoint, fonts);
    if (!resolved) continue;
    const { font, glyph } = resolved;
    const effectiveCodePoint = resolved.codePoint;
    const [width, height, bearingX, bearingY, advance, rectX, rectY, rectW, rectH] = glyph;
    const scale = (TITLE_FONT_SIZE / font.meta.pointSize) * font.meta.scale;
    const glyphAdvance = advance * scale;
    const whitespace = isWhitespace(effectiveCodePoint);

    if (
      !whitespace &&
      effectiveCodePoint !== 0x200b &&
      effectiveCodePoint !== 0x2060 &&
      effectiveCodePoint !== 0xad &&
      effectiveCodePoint !== 0x03 &&
      effectiveCodePoint !== 0x0a &&
      effectiveCodePoint !== 0x0d
    ) {
      const textWidth = xAdvance + glyphAdvance;
      if (textWidth > renderedWidth) renderedWidth = textWidth;
      rawWidth = textWidth;
      const ascender = font.meta.ascentLine * scale;
      const descender = font.meta.descentLine * scale;
      if (!hasMetrics) {
        maxAscender = ascender;
        minDescender = descender;
        hasMetrics = true;
      } else {
        if (ascender > maxAscender) maxAscender = ascender;
        if (descender < minDescender) minDescender = descender;
      }
      runs.push({
        font,
        scale,
        width,
        height,
        bearingX,
        bearingY,
        advance,
        offset: xAdvance,
        rectX,
        rectY,
        rectW,
        rectH,
        codePoint: effectiveCodePoint,
      });
    }
    xAdvance += glyphAdvance;
  }

  // TMP_Text.CalculatePreferredValues adds the serialized x/z margins before
  // rounding: (int)((width + margin.x + margin.z) * 100 + 1f) / 100f.
  const marginsWidth =
    (TITLE_MARGIN_LEFT > 0 ? TITLE_MARGIN_LEFT : 0) +
    (TITLE_MARGIN_RIGHT > 0 ? TITLE_MARGIN_RIGHT : 0);
  const preferredWidth = Math.trunc((renderedWidth + marginsWidth) * 100 + 1) / 100;
  const scrolling = preferredWidth >= MASK_WIDTH;
  // CustomTextScroll.SetData sets sizeDelta.x to 255 for non-scrolling titles
  // and to preferredWidth otherwise.
  const rectWidth = scrolling ? preferredWidth : MASK_WIDTH;
  // TMP line box width: ComputeMarginSize() subtracts x/z margins, then the
  // generation pass adds 0.0001f before centering.
  const lineWidth = rectWidth - TITLE_MARGIN_LEFT - TITLE_MARGIN_RIGHT + 0.0001;

  return {
    runs,
    rawWidth,
    preferredWidth,
    scrolling,
    rectWidth,
    lineWidth,
    maxAscender,
    minDescender,
  };
}

const SQRT_2 = Math.sqrt(2);

interface TmpParams {
  scale: number;
  alphaClip: number;
  bias: number;
  weight: number;
  outline: number;
  softness: number;
}

function tmpParams(scale: number): TmpParams {
  const weight = TITLE_FACE_DILATE * TITLE_SCALE_RATIO_A * 0.5;
  const outline = TITLE_OUTLINE_WIDTH * TITLE_SCALE_RATIO_A * scale;
  const softness = TITLE_OUTLINE_SOFTNESS * TITLE_SCALE_RATIO_A * scale;
  const alphaClip =
    (1 - TITLE_OUTLINE_WIDTH * TITLE_SCALE_RATIO_A - TITLE_OUTLINE_SOFTNESS * TITLE_SCALE_RATIO_A) *
      0.5 -
    0.5 / scale -
    weight;
  const bias = 0.5 - weight + 0.5 / scale;
  return { scale, alphaClip, bias, weight, outline, softness };
}

function sampleAtlas(font: LoadedFont, u: number, v: number): number {
  const { atlasWidth: width, atlasHeight: height } = font.meta;
  const atlas = font.atlas;
  const tx = u * width - 0.5;
  // The decoded PNG is stored top-down; Unity's V axis is bottom-up.
  const ty = (1 - v) * height - 0.5;
  const x0 = Math.floor(tx);
  const y0 = Math.floor(ty);
  const fx = tx - x0;
  const fy = ty - y0;
  const wrapX = (x: number) => ((x % width) + width) % width;
  const wrapY = (y: number) => ((y % height) + height) % height;
  const xa = wrapX(x0);
  const xb = wrapX(x0 + 1);
  const ya = wrapY(y0) * width;
  const yb = wrapY(y0 + 1) * width;
  const a = atlas[ya + xa] / 255;
  const b = atlas[ya + xb] / 255;
  const c = atlas[yb + xa] / 255;
  const d = atlas[yb + xb] / 255;
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

interface TitleRenderOptions {
  /** Show the title as painted at scroll position 0 (game default). */
  scrollOffset?: number;
}

function clamp01(value: number): number {
  if (!(value > 0)) return 0;
  if (value > 1) return 1;
  return value;
}

function clampByte(value: number): number {
  if (!(value > 0)) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

function renderTitleRgba(
  text: string,
  ribbonPixels: Buffer,
  region: RegionId,
  options: TitleRenderOptions = {},
): Uint8Array {
  const fonts = resolveTitleFonts(region);
  const layout = layoutTitle(text, fonts);

  // Work in premultiplied RGBA so TMP's `Blend One OneMinusSrcAlpha` and the UI
  // sprite's `Blend SrcAlpha OneMinusSrcAlpha` can be composited in the right order.
  const outW = TITLE_PIXEL_WIDTH;
  const outH = TITLE_PIXEL_HEIGHT;
  const fb = new Float32Array(outW * outH * 4);
  // Premultiply the upscaled ribbon into the framebuffer.
  for (let i = 0; i < outW * outH; i++) {
    const o = i * 4;
    const a = ribbonPixels[o + 3] / 255;
    fb[o] = (ribbonPixels[o] / 255) * a;
    fb[o + 1] = (ribbonPixels[o + 1] / 255) * a;
    fb[o + 2] = (ribbonPixels[o + 2] / 255) * a;
    fb[o + 3] = a;
  }

  const maskLeft = MASK_LEFT - RIBBON_X;
  const maskTop = MASK_TOP - RIBBON_Y;
  const maskRight = maskLeft + MASK_WIDTH;
  const maskBottom = maskTop + MASK_HEIGHT;

  // `CustomTextScroll.SetData` sizes the TMP rect to `rectWidth`; the
  // HorizontalLayoutGroup places the first (margin-bearing) copy at the block
  // left edge. TMP adds the left margin to the anchor and centres the line box
  // inside the remaining marginWidth.
  const baselineY = TITLE_CENTER_Y - RIBBON_Y + (layout.maxAscender + layout.minDescender) / 2;
  const scrollOffset = options.scrollOffset ?? 0;
  const textLeft =
    maskLeft + TITLE_MARGIN_LEFT + (layout.lineWidth - layout.rawWidth) / 2 - scrollOffset;

  const faceRgbR = TITLE_FACE_COLOR[0] * TITLE_FACE_COLOR[3];
  const faceRgbG = TITLE_FACE_COLOR[1] * TITLE_FACE_COLOR[3];
  const faceRgbB = TITLE_FACE_COLOR[2] * TITLE_FACE_COLOR[3];
  const outlineRgbR = TITLE_OUTLINE_COLOR[0] * TITLE_OUTLINE_COLOR[3];
  const outlineRgbG = TITLE_OUTLINE_COLOR[1] * TITLE_OUTLINE_COLOR[3];
  const outlineRgbB = TITLE_OUTLINE_COLOR[2] * TITLE_OUTLINE_COLOR[3];

  for (const run of layout.runs) {
    const { font, scale } = run;
    const cursorX = textLeft + run.offset;
    const padding = TITLE_PADDING;
    const quadLeft = cursorX + (run.bearingX - padding) * scale;
    const quadTop = baselineY - (run.bearingY + padding) * scale;
    const quadWidth = (run.width + padding * 2) * scale;
    const quadHeight = (run.height + padding * 2) * scale;
    const quadRight = quadLeft + quadWidth;
    const quadBottom = quadTop + quadHeight;

    const atlasW = font.meta.atlasWidth;
    const atlasH = font.meta.atlasHeight;
    const u0 = (run.rectX - padding) / atlasW;
    const u1 = (run.rectX + padding + run.rectW) / atlasW;
    const v0 = (run.rectY - padding) / atlasH;
    const v1 = (run.rectY + padding + run.rectH) / atlasH;

    // TMP passes `xScale = character scale * lossyScale` in the second UV
    // channel; on the 1080-wide reference canvas lossyScale is 1.
    // `pixelSize = clipW / |UNITY_MATRIX_P2x2 * _ScreenParams| = (0.5, 0.5)`
    // for the full-screen UI canvas, so `rsqrt(length(pixelSize)) = sqrt(2)`.
    // The SDF transition is one physical pixel wide, so the scale grows with
    // the raster density.
    const sdfScale = scale * TITLE_GRADIENT_SCALE * SQRT_2 * RASTER_SCALE;
    const p = tmpParams(sdfScale);

    const xStart = Math.max(0, Math.floor(quadLeft * RASTER_SCALE));
    const xEnd = Math.min(outW, Math.ceil(quadRight * RASTER_SCALE));
    const yStart = Math.max(0, Math.floor(quadTop * RASTER_SCALE));
    const yEnd = Math.min(outH, Math.ceil(quadBottom * RASTER_SCALE));

    for (let py = yStart; py < yEnd; py++) {
      const centerY = (py + 0.5) / RASTER_SCALE;
      if (centerY < quadTop || centerY >= quadBottom) continue;
      if (centerY < maskTop || centerY >= maskBottom) continue;
      const vFrac = (centerY - quadTop) / quadHeight;
      const v = v1 + (v0 - v1) * vFrac;
      for (let px = xStart; px < xEnd; px++) {
        const centerX = (px + 0.5) / RASTER_SCALE;
        if (centerX < quadLeft || centerX >= quadRight) continue;
        if (centerX < maskLeft || centerX >= maskRight) continue;
        const uFrac = (centerX - quadLeft) / quadWidth;
        const u = u0 + (u1 - u0) * uFrac;

        const d = sampleAtlas(font, u, v);
        if (d < p.alphaClip) continue;
        const sd = (p.bias - d) * p.scale;
        const faceAlpha = 1 - clamp01((sd - p.outline * 0.5 + p.softness * 0.5) / (1 + p.softness));
        if (faceAlpha <= 0) continue;
        const outlineAlpha =
          clamp01(sd + p.outline * 0.5) * Math.sqrt(Math.min(1, p.outline));

        const blendedR = faceRgbR + (outlineRgbR - faceRgbR) * outlineAlpha;
        const blendedG = faceRgbG + (outlineRgbG - faceRgbG) * outlineAlpha;
        const blendedB = faceRgbB + (outlineRgbB - faceRgbB) * outlineAlpha;
        const blendedA =
          TITLE_FACE_COLOR[3] + (TITLE_OUTLINE_COLOR[3] - TITLE_FACE_COLOR[3]) * outlineAlpha;
        const srcR = blendedR * faceAlpha;
        const srcG = blendedG * faceAlpha;
        const srcB = blendedB * faceAlpha;
        const srcA = blendedA * faceAlpha;

        const idx = (py * outW + px) * 4;
        const inv = 1 - srcA;
        fb[idx] = srcR + fb[idx] * inv;
        fb[idx + 1] = srcG + fb[idx + 1] * inv;
        fb[idx + 2] = srcB + fb[idx + 2] * inv;
        fb[idx + 3] = srcA + fb[idx + 3] * inv;
      }
    }

  }

  const out = new Uint8Array(outW * outH * 4);
  for (let i = 0; i < outW * outH; i++) {
    const a = clamp01(fb[i * 4 + 3]);
    if (a > 0) {
      out[i * 4] = clampByte((fb[i * 4] / a) * 255);
      out[i * 4 + 1] = clampByte((fb[i * 4 + 1] / a) * 255);
      out[i * 4 + 2] = clampByte((fb[i * 4 + 2] / a) * 255);
      out[i * 4 + 3] = clampByte(a * 255);
    } else {
      out[i * 4] = 0;
      out[i * 4 + 1] = 0;
      out[i * 4 + 2] = 0;
      out[i * 4 + 3] = 0;
    }
  }
  return out;
}

export async function renderTitlePng(
  text: string,
  rarity: TitleRarity,
  region: RegionId,
  options?: TitleRenderOptions,
): Promise<Buffer> {
  const ribbonPixels = await loadRibbon(rarity);
  const rgba = renderTitleRgba(text, ribbonPixels, region, options);
  return encodePngRgba(TITLE_PIXEL_WIDTH, TITLE_PIXEL_HEIGHT, rgba);
}

/* -------------------------------------------------------------------------- */
/* Player name (`TMP_Name`)                                                    */
/* -------------------------------------------------------------------------- */

/** `TMP_Name` RectTransform in the `UI_UserInformation` prefab: 175 × 36 at (148.5, 77.03125). */
const NAME_BOX_X = 148.5;
const NAME_BOX_Y = 77.03125;
const NAME_BOX_WIDTH = 175;
const NAME_BOX_HEIGHT = 36;
const NAME_FONT_SIZE_BASE = 30;
const NAME_FONT_SIZE_MIN = 18;
const NAME_FONT_SIZE_MAX = 30;

// Plain `MorisawaUDShinGoGB2022-SC-R SDF Material` / `SEGA_MaruGothicDB SDF Material` has
// _FaceDilate = _OutlineWidth = _OutlineSoftness = 0, so TMP's GetPadding() returns 1.25.
const NAME_PADDING = 1.25;
const NAME_GRADIENT_SCALE = 6;

/**
 * Integer-aligned canvas region rendered to a PNG for the name label. Aligning the raster to the
 * 1080 × 464.06 canvas pixel grid avoids browser resampling of fractional `<image>` placement;
 * the output PNG is rasterized at `RASTER_SCALE`× this logical box.
 */
export const NAME_RENDER_BOX = { x: 146, y: 75, width: 180, height: 40 } as const;

function measureNameAdvance(text: string, fonts: LoadedFont[], fontSize: number): number {
  let advance = 0;
  for (const character of text) {
    const codePoint = character.codePointAt(0) ?? 0;
    if (codePoint === 0x0a || codePoint === 0x0d) continue;
    const resolved = resolveTmpGlyph(codePoint, fonts);
    if (!resolved) continue;
    const { font, glyph } = resolved;
    const scale = (fontSize / font.meta.pointSize) * font.meta.scale;
    advance += glyph[4] * scale;
  }
  return advance;
}

/**
 * `TMP_Name` auto-sizing (`enableAutoSizing`, 18–30 pt) mirrors TMP 1.4.1's bisection loop:
 * on overflow it halves toward the minimum in 0.05 pt steps, then grows back until the width
 * delta is at most 0.05 pt.
 */
function fitNameFontSize(text: string, fonts: LoadedFont[]): number {
  const widthLimit = NAME_BOX_WIDTH + 0.0001;
  let fontSize = Math.min(NAME_FONT_SIZE_MAX, Math.max(NAME_FONT_SIZE_MIN, NAME_FONT_SIZE_BASE));
  let maxFontSize = NAME_FONT_SIZE_MAX;
  let minFontSize = NAME_FONT_SIZE_MIN;
  let loops = 0;

  while (loops <= 21) {
    const width = measureNameAdvance(text, fonts, fontSize);
    if (width > widthLimit) {
      if (fontSize <= NAME_FONT_SIZE_MIN) break;
      maxFontSize = fontSize;
      fontSize -= Math.max((fontSize - minFontSize) / 2, 0.05);
      fontSize = Math.floor(Math.max(fontSize, NAME_FONT_SIZE_MIN) * 20 + 0.5) / 20;
    } else {
      const delta = maxFontSize - minFontSize;
      if (!(delta > 0.051 && fontSize < NAME_FONT_SIZE_MAX)) break;
      minFontSize = fontSize;
      fontSize += Math.max((maxFontSize - fontSize) / 2, 0.05);
      fontSize = Math.floor(Math.min(fontSize, NAME_FONT_SIZE_MAX) * 20 + 0.5) / 20;
    }
    loops += 1;
  }
  return fontSize;
}

function layoutName(text: string, fonts: LoadedFont[], fontSize: number) {
  const runs: GlyphRun[] = [];
  let advance = 0;
  let maxAscender = 0;
  let minDescender = 0;
  let hasMetrics = false;

  for (const character of text) {
    const codePoint = character.codePointAt(0) ?? 0;
    if (codePoint === 0x0a || codePoint === 0x0d) continue;
    const resolved = resolveTmpGlyph(codePoint, fonts);
    if (!resolved) continue;
    const { font, glyph, codePoint: effectiveCodePoint } = resolved;
    const [width, height, bearingX, bearingY, glyphAdvance, rectX, rectY, rectW, rectH] = glyph;
    const scale = (fontSize / font.meta.pointSize) * font.meta.scale;
    const scaledAdvance = glyphAdvance * scale;
    const whitespace = isWhitespace(effectiveCodePoint);

    if (
      !whitespace &&
      effectiveCodePoint !== 0x200b &&
      effectiveCodePoint !== 0x2060 &&
      effectiveCodePoint !== 0xad &&
      effectiveCodePoint !== 0x03
    ) {
      const ascender = font.meta.ascentLine * scale;
      const descender = font.meta.descentLine * scale;
      if (!hasMetrics) {
        maxAscender = ascender;
        minDescender = descender;
        hasMetrics = true;
      } else {
        if (ascender > maxAscender) maxAscender = ascender;
        if (descender < minDescender) minDescender = descender;
      }
      runs.push({
        font,
        scale,
        width,
        height,
        bearingX,
        bearingY,
        advance: glyphAdvance,
        offset: advance,
        rectX,
        rectY,
        rectW,
        rectH,
        codePoint: effectiveCodePoint,
      });
    }
    advance += scaledAdvance;
  }

  return { runs, advance, maxAscender, minDescender, hasMetrics };
}

function renderNameRgba(name: string, region: RegionId): Uint8Array {
  const fonts = resolveTitleFonts(region);
  const fontSize = fitNameFontSize(name, fonts);
  const layout = layoutName(name, fonts, fontSize);
  const { x: imageX, y: imageY, width: imageWidth, height: imageHeight } = NAME_RENDER_BOX;
  const outW = imageWidth * RASTER_SCALE;
  const outH = imageHeight * RASTER_SCALE;
  const alphaBuffer = new Float32Array(outW * outH);

  const baselineY =
    NAME_BOX_Y +
    NAME_BOX_HEIGHT / 2 +
    (layout.hasMetrics ? (layout.maxAscender + layout.minDescender) / 2 : 0.38 * fontSize);
  const baselineLocal = baselineY - imageY;
  const textLeftLocal = NAME_BOX_X - imageX;
  const padding = NAME_PADDING;

  for (const run of layout.runs) {
    const { font, scale } = run;
    const cursorX = textLeftLocal + run.offset;
    const quadLeft = cursorX + (run.bearingX - padding) * scale;
    const quadTop = baselineLocal - (run.bearingY + padding) * scale;
    const quadWidth = (run.width + padding * 2) * scale;
    const quadHeight = (run.height + padding * 2) * scale;
    const quadRight = quadLeft + quadWidth;
    const quadBottom = quadTop + quadHeight;

    const atlasW = font.meta.atlasWidth;
    const atlasH = font.meta.atlasHeight;
    const u0 = (run.rectX - padding) / atlasW;
    const u1 = (run.rectX + padding + run.rectW) / atlasW;
    const v0 = (run.rectY - padding) / atlasH;
    const v1 = (run.rectY + padding + run.rectH) / atlasH;

    // `xScale` in TMP's second UV channel is character scale; the SDF shader multiplies by
    // `_GradientScale` and the full-screen UI canvas contributes sqrt(2) for both axes.
    // The SDF transition is one physical pixel wide, so the scale grows with the raster
    // density.
    const sdfScale = scale * NAME_GRADIENT_SCALE * SQRT_2 * RASTER_SCALE;

    const xStart = Math.max(0, Math.floor(quadLeft * RASTER_SCALE));
    const xEnd = Math.min(outW, Math.ceil(quadRight * RASTER_SCALE));
    const yStart = Math.max(0, Math.floor(quadTop * RASTER_SCALE));
    const yEnd = Math.min(outH, Math.ceil(quadBottom * RASTER_SCALE));

    for (let py = yStart; py < yEnd; py++) {
      const centerY = (py + 0.5) / RASTER_SCALE;
      if (centerY < quadTop || centerY >= quadBottom) continue;
      const vFrac = (centerY - quadTop) / quadHeight;
      const v = v1 + (v0 - v1) * vFrac;
      for (let px = xStart; px < xEnd; px++) {
        const centerX = (px + 0.5) / RASTER_SCALE;
        if (centerX < quadLeft || centerX >= quadRight) continue;
        const uFrac = (centerX - quadLeft) / quadWidth;
        const u = u0 + (u1 - u0) * uFrac;
        const d = sampleAtlas(font, u, v);
        // Plain SDF material: weight, outline and softness are all zero.
        const alpha = clamp01((d - 0.5) * sdfScale + 0.5);
        if (alpha <= 0) continue;
        const index = py * outW + px;
        alphaBuffer[index] = alpha + alphaBuffer[index] * (1 - alpha);
      }
    }
  }

  const rgba = new Uint8Array(outW * outH * 4);
  for (let i = 0; i < alphaBuffer.length; i++) {
    // TMP_Name vertex colour is black; premultiplied RGB stays zero at every coverage.
    rgba[i * 4 + 3] = clampByte(alphaBuffer[i] * 255);
  }
  return rgba;
}

export function renderNamePng(name: string, region: RegionId): Buffer {
  return encodePngRgba(
    NAME_RENDER_BOX.width * RASTER_SCALE,
    NAME_RENDER_BOX.height * RASTER_SCALE,
    renderNameRgba(name, region),
  );
}
