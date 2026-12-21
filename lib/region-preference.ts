const STORAGE_KEY = "soruto-region";
export const REGION_COOKIE_NAME = "soruto-region";

export function loadStoredRegion(): "sdgb" | "sdga" | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === "sdgb" || value === "sdga") return value;
  } catch {
    // Storage may be unavailable; fall back to the cookie below.
  }
  try {
    const match = window.document.cookie.match(
      new RegExp(`(?:^|;\\s*)${REGION_COOKIE_NAME}=([^;]+)`),
    );
    const value = match ? decodeURIComponent(match[1]) : null;
    return value === "sdgb" || value === "sdga" ? value : null;
  } catch {
    return null;
  }
}

export function storeRegionPreference(region: "sdgb" | "sdga"): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, region);
  } catch {
    // Storage may be unavailable in private mode.
  }
  try {
    window.document.cookie = `${REGION_COOKIE_NAME}=${region}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Cookie writes may also be restricted.
  }
}
