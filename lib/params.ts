export type SearchParamsRecord = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function spText(
  searchParams: SearchParamsRecord,
  key: string,
): string | undefined {
  const raw = firstParam(searchParams[key]);
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function spInt(
  searchParams: SearchParamsRecord,
  key: string,
  fallback: number,
): number {
  const raw = spText(searchParams, key);
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : fallback;
}

export function spNumber(
  searchParams: SearchParamsRecord,
  key: string,
): number | undefined {
  const raw = spText(searchParams, key);
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

export function spList(searchParams: SearchParamsRecord, key: string): string[] {
  const raw = spText(searchParams, key);
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Build a URL query string from a params record, dropping empty values. */
export function buildQuery(
  base: Record<string, string | number | undefined | null>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(base)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function withRegion(path: string, region: string, extra?: Record<string, string | number | undefined>): string {
  return `${path}${buildQuery({ region, ...(extra ?? {}) })}`;
}
