const STORAGE_KEY = "soruto-region";
const COOKIE_KEY = "soruto-region";

export function loadStoredRegion(): "sdgb" | "sdga" | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "sdgb" || value === "sdga" ? value : null;
  } catch {
    return null;
  }
}

export function storeRegionPreference(region: "sdgb" | "sdga"): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, region);
    window.document.cookie = `${COOKIE_KEY}=${region}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Storage may be unavailable in private mode; switching still works via the URL.
  }
}
