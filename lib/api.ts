export const DEFAULT_CACHE_CONTROL = "public, s-maxage=600, stale-while-revalidate=86400";

export function jsonResponse(
  data: unknown,
  init: { status?: number; cacheControl?: string; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(data), {
    status: init.status ?? 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": init.cacheControl ?? DEFAULT_CACHE_CONTROL,
      "access-control-allow-origin": "*",
      ...init.headers,
    },
  });
}

export function ok<T>(data: T, meta?: Record<string, unknown>): Response {
  return jsonResponse({ ok: true, data, ...(meta ? { meta } : {}) });
}

export function fail(
  message: string,
  options: { status?: number; code?: string; details?: unknown } = {},
): Response {
  return jsonResponse(
    {
      ok: false,
      error: {
        code: options.code ?? "ERROR",
        message,
        ...(options.details !== undefined ? { details: options.details } : {}),
      },
    },
    { status: options.status ?? 400, cacheControl: "no-store" },
  );
}

export function errorResponse(error: unknown): Response {
  const status =
    error && typeof error === "object" && "status" in error && typeof error.status === "number"
      ? error.status
      : 500;
  const code =
    error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? error.code
      : "INTERNAL_ERROR";
  const message = error instanceof Error ? error.message : String(error);
  return fail(message, { status, code });
}

export function preflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "access-control-max-age": "86400",
    },
  });
}

/* --------------------------- query parameter helpers --------------------------- */

export function getParam(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  if (value === null) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getIntParam(
  params: URLSearchParams,
  key: string,
  fallback?: number,
): number | undefined {
  const raw = getParam(params, key);
  if (raw === undefined) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : fallback;
}

export function getNumberParam(params: URLSearchParams, key: string): number | undefined {
  const raw = getParam(params, key);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

export function getBoolParam(params: URLSearchParams, key: string): boolean {
  const raw = getParam(params, key)?.toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes" || raw === "on";
}

export function getListParam(params: URLSearchParams, key: string): string[] {
  const raw = getParam(params, key);
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function pageFromParams(
  params: URLSearchParams,
  defaults: { pageSize?: number; maxPageSize?: number } = {},
): { page: number; pageSize: number } {
  const page = Math.max(1, getIntParam(params, "page", 1) ?? 1);
  const pageSize = Math.max(
    1,
    Math.min(
      defaults.maxPageSize ?? 200,
      getIntParam(params, "pageSize", defaults.pageSize ?? 48) ?? defaults.pageSize ?? 48,
    ),
  );
  return { page, pageSize };
}
