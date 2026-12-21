"use client";

import { useEffect, useRef, useState } from "react";

import { CatalogImage } from "@/components/catalog-image";
import {
  createDefaultFrameScene,
  type DefaultFrameController,
} from "@/lib/client/default-frame-scene";
import { DEFAULT_FRAME_FALLBACK_URL } from "@/lib/catalog/kira-frames";
import { cn } from "@/lib/utils";

const FRAME_ASPECT = 1080 / 452;
const FRAME_WIDTH = 1080;

interface DefaultFrameImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  loading?: "lazy" | "eager";
}

/**
 * Frame id 1 (デフォルト) / 0: the cabinet's frame texture is transparent, so the
 * animated default upper-monitor background (`UI_CMN_SubBG`) shows through. We
 * replay the prefab scene (2D layers + 3D meshes + its 10s animator loop).
 */
export function DefaultFrameImage({
  src,
  alt,
  className,
  sizes,
  loading = "lazy",
}: DefaultFrameImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackSrc = DEFAULT_FRAME_FALLBACK_URL;
  const primarySrc = src || fallbackSrc;
  const [readySrc, setReadySrc] = useState<string | null>(null);
  const ready = readySrc === primarySrc;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let raf = 0;
    let controller: DefaultFrameController | null = null;
    let observer: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let visible = true;
    const reducedMotion =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;

    const resizeCanvas = () => {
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
        controller?.resize(width, height);
      }
    };

    resizeCanvas();
    observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(
        (records) => {
          const record = records[records.length - 1];
          if (record) visible = record.isIntersecting;
        },
        { rootMargin: "80px" },
      );
      io.observe(canvas);
    }

    let lastTick = 0;
    const tick = (now: number) => {
      if (disposed) return;
      raf = window.requestAnimationFrame(tick);
      if (!controller || !visible || document.hidden) return;
      if (now - lastTick < 33) return;
      lastTick = now;
      controller.render(now / 1000);
    };

    createDefaultFrameScene(canvas, () => {
      if (disposed) return;
      setReadySrc(primarySrc);
    })
      .then((created) => {
        if (disposed) {
          created.dispose();
          return;
        }
        controller = created;
        resizeCanvas();
        if (reducedMotion) {
          controller.render(1.2);
        } else {
          raf = window.requestAnimationFrame(tick);
        }
      })
      .catch(() => {
        // Fallback static image stays visible.
      });

    return () => {
      disposed = true;
      observer?.disconnect();
      io?.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
      controller?.dispose();
    };
  }, [primarySrc]);

  return (
    <span className="relative block h-full w-full">
      <CatalogImage src={primarySrc} alt={alt} loading={loading} sizes={sizes} />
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
