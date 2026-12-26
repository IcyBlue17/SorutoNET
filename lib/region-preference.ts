const STORAGE_KEY = "soruto-region";

export function loadStoredRegion(): "sdgb" | "sdga" | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === "sdgb" || value === "sdga") return value;
  } catch {
    // Storage may be unavailable.
  }
  return null;
}

export function storeRegionPreference(region: "sdgb" | "sdga"): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, region);
  } catch {
    // Storage may be unavailable in private mode.
  }
}
