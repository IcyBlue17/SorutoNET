"use client";

import gsap from "gsap";

let configured = false;

/** Shared GSAP instance tuned for high-refresh (120Hz) displays. */
export function getGsap() {
  if (!configured && typeof window !== "undefined") {
    configured = true;
    // -1 means "uncapped": follow the display's native requestAnimationFrame cadence
    // (120fps on ProMotion/120Hz monitors) instead of clamping to 60fps.
    gsap.ticker.fps(-1);
    gsap.config({ force3D: true });
    gsap.ticker.lagSmoothing(500, 33);
  }
  return gsap;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
