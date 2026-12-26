"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Maximize2, X } from "lucide-react";

import { EASE_IN, EASE_OUT, prefersReducedMotion } from "@/lib/client/motion";
import { lockBodyScroll } from "@/lib/client/scroll-lock";
import { cn } from "@/lib/utils";

interface DetailModalProps {
  children: ReactNode;
  onClose: () => void;
  label?: string;
  className?: string;
  href?: string;
}

const openPanels: HTMLElement[] = [];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** Centered modal with a blurred backdrop and native open/close motion. */
export function DetailModal({ children, onClose, label, className, href }: DetailModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const [opener] = useState(() =>
    typeof document === "undefined" ? null : document.activeElement,
  );

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel || prefersReducedMotion()) return;
    const backdropAnim = backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 240,
      easing: "ease-out",
    });
    const panelAnim = panel.animate(
      [
        { opacity: 0, transform: "translateY(18px) scale(0.965)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 360, easing: EASE_OUT },
    );
    return () => {
      backdropAnim.cancel();
      panelAnim.cancel();
    };
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel || prefersReducedMotion()) {
      onCloseRef.current();
      return;
    }
    const backdropAnim = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 180,
      easing: EASE_IN,
      fill: "forwards",
    });
    const panelAnim = panel.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateY(10px) scale(0.98)" },
      ],
      { duration: 200, easing: EASE_IN, fill: "forwards" },
    );
    Promise.all([backdropAnim.finished, panelAnim.finished]).then(
      () => onCloseRef.current(),
      () => {},
    );
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const release = lockBodyScroll();
    openPanels.push(panel);
    if (!panel.contains(document.activeElement)) {
      closeButtonRef.current?.focus({ preventScroll: true });
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (openPanels[openPanels.length - 1] !== panel) return;
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (!(activeElement instanceof HTMLElement) || !panel.contains(activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      release();
      window.removeEventListener("keydown", onKeyDown);
      const index = openPanels.indexOf(panel);
      if (index !== -1) openPanels.splice(index, 1);
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [requestClose, opener]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-black/30 backdrop-blur-md"
        onClick={requestClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          "relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xl sm:p-6",
          className,
        )}
      >
        {href ? (
          <Link
            href={href}
            prefetch={false}
            aria-label="打开独立页面"
            title="打开独立页面"
            className="absolute top-3 right-13 z-10 grid size-8 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Maximize2 className="size-4" />
          </Link>
        ) : null}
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
