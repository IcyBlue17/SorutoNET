export type SearchParamsRecord = Record<string, string | string[] | undefined>;

export function spText(
  searchParams: SearchParamsRecord,
  key: string,
): string | undefined {
  const raw = searchParams[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Strict non-negative integer id; rejects "3abc", "1e3" and overlong input. */
export function parseId(raw: string): number | null {
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
}
