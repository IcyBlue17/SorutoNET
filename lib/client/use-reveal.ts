"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

import { EASE_OUT, prefersReducedMotion } from "./motion";

export function useReveal(
  ref: RefObject<HTMLElement | null>,
  key: string,
  serverRendered = false,
): void {
  const shownKey = useRef(serverRendered ? key : "");

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    if (shownKey.current === key) return;
    shownKey.current = key;
    if (prefersReducedMotion()) return;
    const nodes = container.querySelectorAll<HTMLElement>("[data-reveal]");
    const animations: Animation[] = [];
    nodes.forEach((node, index) => {
      const delay =
        nodes.length > 1
          ? (index / (nodes.length - 1)) * Math.min(320, nodes.length * 12)
          : 0;
      animations.push(
        node.animate(
          [
            { opacity: 0, transform: "translateY(14px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 400, easing: EASE_OUT, delay, fill: "backwards" },
        ),
      );
    });
    return () => {
      for (const animation of animations) animation.cancel();
    };
  }, [ref, key]);
}
