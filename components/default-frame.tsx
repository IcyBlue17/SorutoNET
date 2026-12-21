"use client";

import { useEffect, useRef, useState } from "react";

import { CatalogImage } from "@/components/catalog-image";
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
 * animated default upper-monitor background (`UI_CMN_SubBG_Game`) shows through.
 * We draw that artwork with a gentle cabinet-style motion loop.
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
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let image: HTMLImageElement | null = null;
    let raf = 0;
    let visible = true;
    let disposed = false;
    const reducedMotion =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;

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
        if (image) draw(performance.now() / 1000);
      }
    };

    const draw = (time: number) => {
      if (!image) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const zoom = 1.03 + 0.012 * Math.sin(time * 0.55);
      const panX = Math.sin(time * 0.31) * w * 0.006;
      const panY = Math.cos(time * 0.27) * h * 0.008;
      const dw = w * zoom;
      const dh = h * zoom;
      ctx.drawImage(image, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);

      // Soft moving sheen.
      const sweep = ((time * 0.12) % 1) * (w + h * 0.8) - h * 0.4;
      const sheen = ctx.createLinearGradient(sweep - h * 0.3, 0, sweep + h * 0.3, h);
      sheen.addColorStop(0, "rgba(255,255,255,0)");
      sheen.addColorStop(0.5, "rgba(255,255,255,0.18)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);

      // Twinkling sparkles.
      for (let i = 0; i < 18; i++) {
        const px = (((i * 73) % 100) / 100) * w;
        const py = (((i * 37 + 13) % 100) / 100) * h;
        const phase = time * (1.1 + (i % 5) * 0.17) + i * 1.7;
        const alpha = Math.max(0, Math.sin(phase)) * 0.55;
        if (alpha <= 0) continue;
        const r = (0.8 + (i % 3) * 0.45) * (w / 720);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const tick = (now: number) => {
      if (disposed) return;
      raf = window.requestAnimationFrame(tick);
      if (!visible || !image) return;
      draw(now / 1000);
    };

    const start = (img: HTMLImageElement) => {
      if (disposed) return;
      image = img;
      setReadySrc(primarySrc);
      resize();
      if (reducedMotion) {
        draw(1.2);
      } else if (!raf) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    const load = (source: string, isFallback: boolean) => {
      const img = new Image();
      img.decoding = "async";
      img.crossOrigin = "anonymous";
      img.onload = () => start(img);
      img.onerror = () => {
        if (!isFallback && primarySrc !== fallbackSrc) load(fallbackSrc, true);
      };
      img.src = source;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    let io: IntersectionObserver | null = null;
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
    load(primarySrc, primarySrc === fallbackSrc);

    return () => {
      disposed = true;
      observer.disconnect();
      io?.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [primarySrc, fallbackSrc]);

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
