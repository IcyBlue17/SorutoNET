"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { getGsap, prefersReducedMotion } from "@/lib/client/gsap";
import { lockBodyScroll } from "@/lib/client/scroll-lock";
import { cn } from "@/lib/utils";

interface DetailModalProps {
  children: ReactNode;
  onClose: () => void;
  label?: string;
  className?: string;
}

/** Centered modal with a blurred backdrop and GSAP 120Hz open/close motion. */
export function DetailModal({ children, onClose, label, className }: DetailModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel) return;
    const gsap = getGsap();
    if (prefersReducedMotion()) {
      gsap.set([backdrop, panel], { opacity: 1, clearProps: "transform" });
      return;
    }
    const timeline = gsap.timeline();
    timeline
      .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: "power2.out" }, 0)
      .fromTo(
        panel,
        { opacity: 0, y: 18, scale: 0.965 },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: "power3.out", clearProps: "transform" },
        0,
      );
    return () => {
      timeline.kill();
    };
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const finish = () => onCloseRef.current();
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel || prefersReducedMotion()) {
      finish();
      return;
    }
    const gsap = getGsap();
    const timeline = gsap.timeline({ onComplete: finish });
    timeline
      .to(backdrop, { opacity: 0, duration: 0.18, ease: "power2.in" }, 0)
      .to(
        panel,
        { opacity: 0, y: 10, scale: 0.98, duration: 0.2, ease: "power2.in", clearProps: "transform" },
        0,
      );
  }, []);

  useEffect(() => {
    const release = lockBodyScroll();
    closeButtonRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      release();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [requestClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-black/30 backdrop-blur-md"
        style={{ opacity: 0 }}
        onClick={requestClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        style={{ opacity: 0 }}
        className={cn(
          "relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xl will-change-transform sm:p-6",
          className,
        )}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={requestClose}
          aria-label="关闭"
          className="absolute top-3 right-3 z-10 grid size-8 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
