"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";

interface NavLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
  title?: string;
  "aria-label"?: string;
  "aria-current"?: "page" | undefined;
}

export function NavLink({
  href,
  className,
  children,
  title,
  "aria-label": ariaLabel,
  "aria-current": ariaCurrent,
}: NavLinkProps) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      href={href}
      prefetch={intent ? true : false}
      onPointerEnter={() => setIntent(true)}
      onFocus={() => setIntent(true)}
      className={className}
      title={title}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
    >
      {children}
    </Link>
  );
}
