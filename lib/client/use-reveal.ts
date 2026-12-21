"use client";

import { useEffect, type RefObject } from "react";

import { getGsap, prefersReducedMotion } from "./gsap";

/** Staggered GPU-only reveal for `[data-reveal]` children, tuned for 120Hz. */
export function useReveal(ref: RefObject<HTMLElement | null>, key: string): void {
  useEffect(() => {
    const container = ref.current;
    if (!container || prefersReducedMotion()) return;
    const nodes = container.querySelectorAll<HTMLElement>("[data-reveal]");
    if (nodes.length === 0) return;

    const gsap = getGsap();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        nodes,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          ease: "power3.out",
          stagger: { amount: Math.min(0.32, nodes.length * 0.012), from: "start" },
          clearProps: "opacity,transform",
        },
      );
    }, container);

    return () => ctx.revert();
  }, [ref, key]);
}
