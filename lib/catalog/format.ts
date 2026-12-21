import type { MusicRef } from "./types";

export function musicRefLabel(ref: MusicRef): string {
  return ref.name ? ref.name : `#${ref.id}`;
}
