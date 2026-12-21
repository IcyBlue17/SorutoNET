import { createHash } from "node:crypto";

import { COLLECTION_KINDS, pad6, type CollectionKindConfig } from "./kinds";
import { regionConfig } from "./regions";
import type {
  RegionId,
  V3ModuleSpec,
  V3PartitionManifest,
  V3RootManifest,
} from "./types";

export const UPSTREAM_BASE = (
  process.env.CATALOG_V3_BASE_URL || "https://cdn.maimaidx.app"
).replace(/\/+$/, "");

export class CatalogError extends Error {
  status: number;
  code: string;

  constructor(message: string, options: { status?: number; code?: string } = {}) {
    super(message);
    this.name = "CatalogError";
    this.status = options.status ?? 500;
    this.code = options.code ?? "CATALOG_ERROR";
  }
}

const sha256Hex = (text: string): string =>
  createHash("sha256").update(text, "utf8").digest("hex");

/**
 * Resolves a server-relative path under the configured base URL. Rejects absolute URLs,
 * protocol-relative paths, backslashes, control characters and `..` traversal. Mirrors
 * PRiSMKit's `tryResolveV3SameOriginUrl` without needing a browser origin parser.
 */
export function resolveSameOriginPath(relPath: string): string {
  const trimmed = relPath.trim();
  if (!trimmed) throw new CatalogError("V3 路径为空", { status: 502, code: "INVALID_PATH" });
  if (trimmed.includes("\\")) {
    throw new CatalogError(`V3 路径非法：${relPath}`, { status: 502, code: "INVALID_PATH" });
  }
  for (let i = 0; i < trimmed.length; i++) {
    const c = trimmed.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) {
      throw new CatalogError(`V3 路径非法：${relPath}`, { status: 502, code: "INVALID_PATH" });
    }
  }
  if (trimmed.startsWith("//")) {
    throw new CatalogError(`V3 路径非法：${relPath}`, { status: 502, code: "INVALID_PATH" });
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    throw new CatalogError(`V3 路径不是同源相对路径：${relPath}`, {
      status: 502,
      code: "INVALID_PATH",
    });
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    throw new CatalogError(`V3 路径非法：${relPath}`, { status: 502, code: "INVALID_PATH" });
  }
  if (decoded.split("/").some((s) => s === "..")) {
    throw new CatalogError(`V3 路径非法：${relPath}`, { status: 502, code: "INVALID_PATH" });
  }
  if (decoded.includes("\\") || decoded.startsWith("//") || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(decoded)) {
    throw new CatalogError(`V3 路径非法：${relPath}`, { status: 502, code: "INVALID_PATH" });
  }
  const clean = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;
  if (!clean) throw new CatalogError("V3 路径为空", { status: 502, code: "INVALID_PATH" });
  return `${UPSTREAM_BASE}/${clean}`;
}

/** Returns a same-origin URL for [relPath], or null when the path is unsafe. */
export function mediaUrl(relPath: string | null | undefined): string | null {
  if (!relPath) return null;
  try {
    return resolveSameOriginPath(relPath);
  } catch {
    return null;
  }
}

export function expandTemplate(
  pattern: string,
  vars: Record<string, string>,
): string {
  let out = pattern;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replaceAll(`{${key}}`, value);
  }
  return out;
}

/** Shared-media collection image URL using the manifest pattern with deterministic fallback. */
export function collectionImageUrlWithPattern(
  pattern: string | undefined | null,
  kind: CollectionKindConfig,
  id: number,
): string | null {
  if (!kind.hasImage) return null;
  const fallback = `${UPSTREAM_BASE}/v3/media/${kind.folder}/UI_${kind.className}_${pad6(id)}.webp`;
  if (pattern) {
    const expanded = expandTemplate(pattern, {
      folder: kind.folder,
      className: kind.className,
      id6: pad6(id),
      id: String(id),
    });
    const resolved = mediaUrl(expanded);
    if (resolved) return resolved;
  }
  return fallback;
}

/** Shared-media URLs of the FX_Frame shader textures for an animated frame. */
export function frameEffectUrls(id: number): {
  mask: string;
  pattern: string;
  ramp: string;
} {
  const id6 = pad6(id);
  return {
    mask: `${UPSTREAM_BASE}/v3/media/frame/UI_FrameMask_${id6}.webp`,
    pattern: `${UPSTREAM_BASE}/v3/media/frame/UI_FramePattern_${id6}.webp`,
    ramp: `${UPSTREAM_BASE}/v3/media/frame/FX_Frame_Rainbow.webp`,
  };
}

/** Shared-media URL of the default blank-frame background (UI_CMN_SubBG_Game). */
export function defaultFrameBackgroundUrl(): string {
  return `${UPSTREAM_BASE}/v3/media/frame/UI_CMN_SubBG_Game.webp`;
}

export function collectionImageUrl(kindName: string, id: number, pattern?: string | null): string | null {
  const kind = COLLECTION_KINDS[kindName];
  if (!kind) return null;
  return collectionImageUrlWithPattern(pattern, kind, id);
}

/** Jacket WebP URL: `song.jacket` when same-origin, else the manifest pattern / shared pool. */
export function jacketUrlWithPattern(
  pattern: string | undefined | null,
  songId: number,
  relPath?: string | null,
): string {
  if (relPath) {
    const resolved = mediaUrl(relPath);
    if (resolved) return resolved;
  }
  const id6 = pad6(songId % 10000);
  if (pattern) {
    const expanded = expandTemplate(pattern, {
      songId6: id6,
      id6,
      songId: String(songId),
      id: String(songId),
    });
    const resolved = mediaUrl(expanded);
    if (resolved) return resolved;
  }
  return `${UPSTREAM_BASE}/v3/media/jacket/${id6}.webp`;
}

/* ------------------------------------------------------------------ */
/* Caching                                                             */
/* ------------------------------------------------------------------ */

interface MemEntry {
  value: unknown;
  expiresAt: number;
}

const globalCache = globalThis as unknown as { __sorutoV3Cache?: Map<string, MemEntry> };
const memCache = globalCache.__sorutoV3Cache ?? (globalCache.__sorutoV3Cache = new Map());

const ROOT_TTL_MS = 30_000;
const IMMUTABLE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Next.js data cache rejects entries over 2MB; skip it for those and rely on memCache. */
const DATA_CACHE_MAX_BYTES = 2 * 1024 * 1024;

async function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = memCache.get(key);
  if (hit && hit.expiresAt > now) return hit.value as T;

  const value = await loader();
  memCache.set(key, { value, expiresAt: Date.now() + ttlMs });
  if (memCache.size > 96) {
    for (const [k, entry] of memCache) {
      if (entry.expiresAt <= now) memCache.delete(k);
    }
    while (memCache.size > 96) {
      const oldest = memCache.keys().next().value;
      if (oldest === undefined) break;
      memCache.delete(oldest);
    }
  }
  return value;
}

async function fetchText(
  url: string,
  options: { expectedSha256?: string; revalidate?: number; noStore?: boolean } = {},
): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: "application/json, text/plain, */*" },
      ...(options.revalidate != null
        ? { next: { revalidate: options.revalidate } }
        : { cache: (options.noStore ? "no-store" : "force-cache") as RequestCache }),
    });
  } catch (error) {
    throw new CatalogError(
      `无法连接目录服务：${error instanceof Error ? error.message : String(error)}`,
      { status: 502, code: "UPSTREAM_UNAVAILABLE" },
    );
  }
  if (!response.ok) {
    throw new CatalogError(`上游返回 HTTP ${response.status}`, {
      status: 502,
      code: "UPSTREAM_HTTP_ERROR",
    });
  }
  const text = await response.text();
  if (options.expectedSha256) {
    const actual = sha256Hex(text);
    if (actual !== options.expectedSha256) {
      throw new CatalogError(
        `V3 文件校验失败（期望 ${options.expectedSha256.slice(0, 12)}…，实际 ${actual.slice(0, 12)}…）`,
        { status: 502, code: "CHECKSUM_MISMATCH" },
      );
    }
  }
  return text;
}

/* ------------------------------------------------------------------ */
/* Manifest + module loading                                           */
/* ------------------------------------------------------------------ */

export function getRootManifest(): Promise<V3RootManifest> {
  return cached("v3:root", ROOT_TTL_MS, async () => {
    const url = `${UPSTREAM_BASE}/v3/manifest.json`;
    const text = await fetchText(url, { revalidate: 60 });
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new CatalogError("V3 根清单不是有效的 JSON", { status: 502, code: "BAD_MANIFEST" });
    }
    const root = parsed as V3RootManifest;
    if (!root || typeof root !== "object" || root.schemaVersion !== 3) {
      throw new CatalogError("V3 根清单 schemaVersion 不受支持", {
        status: 502,
        code: "BAD_MANIFEST",
      });
    }
    if (!root.regions || typeof root.regions !== "object") {
      throw new CatalogError("V3 根清单缺少 regions", { status: 502, code: "BAD_MANIFEST" });
    }
    return root;
  });
}

export async function getPartition(region: RegionId): Promise<V3PartitionManifest> {
  const root = await getRootManifest();
  const key = regionConfig(region).regionKey;
  const entry = root.regions[key];
  if (!entry) {
    throw new CatalogError(`V3 根清单缺少分区 ${key}`, { status: 404, code: "REGION_NOT_FOUND" });
  }
  return cached(`v3:partition:${key}:${entry.sha256}`, IMMUTABLE_TTL_MS, async () => {
    // The manifest path is stable across releases; key the URL by hash so neither the Next.js
    // data cache nor the CDN can pair a new root manifest with an old partition manifest.
    const url = `${resolveSameOriginPath(entry.manifestPath)}?v=${entry.sha256}`;
    const text = await fetchText(url, { revalidate: 60, expectedSha256: entry.sha256 });
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new CatalogError("V3 分区清单不是有效的 JSON", {
        status: 502,
        code: "BAD_MANIFEST",
      });
    }
    const manifest = parsed as V3PartitionManifest;
    if (!manifest || manifest.schemaVersion !== 3) {
      throw new CatalogError("V3 分区清单 schemaVersion 不受支持", {
        status: 502,
        code: "BAD_MANIFEST",
      });
    }
    if (manifest.region !== key) {
      throw new CatalogError(`V3 分区清单 region=${manifest.region} 与期望 ${key} 不符`, {
        status: 502,
        code: "BAD_MANIFEST",
      });
    }
    if (!manifest.modules || typeof manifest.modules !== "object") {
      throw new CatalogError("V3 分区清单缺少 modules", {
        status: 502,
        code: "BAD_MANIFEST",
      });
    }
    return manifest;
  });
}

export async function getModuleSpec(region: RegionId, moduleName: string): Promise<V3ModuleSpec> {
  const partition = await getPartition(region);
  const spec = partition.modules[moduleName];
  if (!spec) {
    throw new CatalogError(`当前分区没有模块 ${moduleName}`, {
      status: 404,
      code: "MODULE_NOT_FOUND",
    });
  }
  return spec;
}

/** Loads and verifies one V3 JSON module (content-addressed, cached in memory). */
export async function getModule<T>(region: RegionId, moduleName: string): Promise<T> {
  const spec = await getModuleSpec(region, moduleName);
  const url = resolveSameOriginPath(spec.path);
  return cached(`v3:module:${url}`, IMMUTABLE_TTL_MS, async () => {
    const text = await fetchText(url, {
      expectedSha256: spec.sha256,
      noStore: (spec.bytes ?? 0) > DATA_CACHE_MAX_BYTES,
    });
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new CatalogError(`V3 模块 ${moduleName} 不是有效的 JSON`, {
        status: 502,
        code: "BAD_MODULE",
      });
    }
  });
}

export async function getModuleWithMeta<T>(
  region: RegionId,
  moduleName: string,
): Promise<{ data: T; spec: V3ModuleSpec; partition: V3PartitionManifest }> {
  const [partition, spec, data] = await Promise.all([
    getPartition(region),
    getModuleSpec(region, moduleName),
    getModule<T>(region, moduleName),
  ]);
  return { data, spec, partition };
}

export async function catalogSummary(region: RegionId) {
  const root = await getRootManifest();
  const partition = await getPartition(region);
  return {
    region,
    upstream: UPSTREAM_BASE,
    rootRevision: root.revision,
    generatedAt: root.generatedAt ?? null,
    partition: {
      region: partition.region,
      revision: partition.revision,
      generatedAt: partition.generatedAt ?? null,
      modules: partition.modules,
      collectionPattern: partition.collectionPattern ?? "",
      jacketPattern: partition.jacketPattern ?? "",
      audioPattern: partition.audioPattern ?? "",
      media: partition.media ?? null,
      sources: partition.sources ?? [],
    },
  };
}
