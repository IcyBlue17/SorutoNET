"use client";

import { useEffect, useRef, useState } from "react";

import { CatalogImage } from "@/components/catalog-image";
import {
  getKiraRenderer,
  type KiraFrameSources,
} from "@/lib/client/kira-renderer";
import {
  KIRA_RAMP_FALLBACK_URL,
  kiraFrameFallbackUrl,
} from "@/lib/catalog/kira-frames";
import type { CollectionFrameEffect } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

const FRAME_ASPECT = 1080 / 452;
const FRAME_WIDTH = 1080;

interface KiraFrameImageProps {
  frameId: number;
  src?: string | null;
  effect: CollectionFrameEffect;
  alt: string;
  className?: string;
  sizes?: string;
  loading?: "lazy" | "eager";
}

/**
 * Animated background frame (Jewel series and other `isEffect` frames).
 * Renders the game's FX_Frame shader via a shared WebGL context, with the
 * static frame image as fallback until the first shader frame is ready.
 */
export function KiraFrameImage({
  frameId,
  src,
  effect,
  alt,
  className,
  sizes,
  loading = "lazy",
}: KiraFrameImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [readyId, setReadyId] = useState<number | null>(null);
  const ready = readyId === frameId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = getKiraRenderer();
    if (!renderer) return;


    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      const fitWidth = Math.min(cw, ch * FRAME_ASPECT);
      const width = Math.max(1, Math.min(FRAME_WIDTH, Math.round(fitWidth * dpr)));
      const height = Math.max(1, Math.round(width / FRAME_ASPECT));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        renderer.invalidate();
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const fallbackMain = kiraFrameFallbackUrl(frameId, "frame");
    const sources: KiraFrameSources = {
      main: { url: src || fallbackMain, fallback: fallbackMain },
      mask: { url: effect.mask, fallback: kiraFrameFallbackUrl(frameId, "mask") },
      pattern: {
        url: effect.pattern,
        fallback: kiraFrameFallbackUrl(frameId, "pattern"),
      },
      ramp: { url: effect.ramp, fallback: KIRA_RAMP_FALLBACK_URL },
    };
    const unregister = renderer.register(frameId, canvas, sources, () =>
      setReadyId(frameId),
    );

    return () => {
      observer.disconnect();
      unregister();
    };
  }, [frameId, src, effect.mask, effect.pattern, effect.ramp]);

  return (
    <span className="relative block h-full w-full">
      {/* Kept mounted behind the canvas so the frame never vanishes if the
          browser fails to composite the WebGL blit (e.g. Safari layers). */}
      <CatalogImage
        src={src || kiraFrameFallbackUrl(frameId, "frame")}
        alt={alt}
        loading={loading}
        sizes={sizes}
      />
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={alt}
        className={cn(
          "absolute inset-0 block h-full w-full object-contain transition-opacity duration-200",
          ready ? "opacity-100" : "opacity-0",
          className,
        )}
      />
    </span>
  );
}
