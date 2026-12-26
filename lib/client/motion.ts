"use client";

/** quartic ease-out */
export const EASE_OUT = "cubic-bezier(0.165, 0.84, 0.44, 1)";
/** cubic ease-in */
export const EASE_IN = "cubic-bezier(0.55, 0.055, 0.675, 0.19)";
const EASE_BACK = "cubic-bezier(0.34, 1.7, 0.64, 1)";

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Small press feedback for pill buttons. */
export function pressPop(element: HTMLElement): void {
  if (prefersReducedMotion()) return;
  element.animate([{ transform: "scale(0.93)" }, { transform: "scale(1)" }], {
    duration: 320,
    easing: EASE_BACK,
  });
}
