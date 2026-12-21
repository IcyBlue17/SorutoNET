/**
 * Frame items whose `FrameData.isEffect` flag is true in the game data.
 *
 * In the game these frames are not drawn as a plain texture: they use the
 * `RD3FX/FX/hy/FX_Frame` shader with the frame image (`_MainTex`), a mask
 * (`_SubTex`), a per-frame pattern (`_PatternTex`) and the shared rainbow ramp
 * (`_RampTex`). The shader is reproduced in `lib/client/kira-renderer.ts`.
 */
export const KIRA_FRAME_IDS: ReadonlySet<number> = new Set([
  109101, 109102, 209102, 209103, 309102, 309103, 409102, 409103, 509102, 509103,
  609102, 609103, 709102, 709103,
]);

export function isKiraFrame(id: number): boolean {
  return KIRA_FRAME_IDS.has(id);
}

export type KiraFramePart = "frame" | "mask" | "pattern";

/** Local fallback textures shipped with the app (used until Catalog V3 publishes them). */
export function kiraFrameFallbackUrl(id: number, part: KiraFramePart): string {
  return `/kira-frames/${id}/${part}.webp`;
}

export const KIRA_RAMP_FALLBACK_URL = "/kira-frames/ramp.webp";

/** Frame id 1 (デフォルト) and missing id 0 show the cabinet's animated default background. */
export function isDefaultFrame(id: number): boolean {
  return id === 0 || id === 1;
}

export const DEFAULT_FRAME_FALLBACK_URL = "/kira-frames/default.webp";
