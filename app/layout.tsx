import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { GitBranch } from "lucide-react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { SiteHeader } from "@/components/site-header";
import pkg from "../package.json";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://maimaidx.app"),
  title: {
    default: "SorutoNET",
    template: "%s · SorutoNET",
  },
  description: "舞萌 DX 收藏品、物品与乐曲查询",
  openGraph: {
    siteName: "SorutoNET",
    locale: "zh_CN",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

const NEXT_VERSION = pkg.dependencies.next.replace(/^[\^~]/, "");
const bunVersion = (process.versions as Record<string, string | undefined>).bun;
const RUNTIME_VERSION = bunVersion ? `Bun ${bunVersion}` : `Node ${process.versions.node}`;

function VercelIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-3">
      <path d="M24 22.525H0l12-21.05 12 21.05Z" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-3">
      <path d="M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z" />
    </svg>
  );
}

function NodeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-3">
      <path
        d="M12 1.5 21.5 7v10L12 22.5 2.5 17V7L12 1.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <text
        x="12"
        y="15.2"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="700"
        fontFamily="var(--font-geist-mono), monospace"
        fill="currentColor"
      >
        JS
      </text>
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const deployEnv =
    process.env.VERCEL_ENV === "production"
      ? "prod"
      : process.env.VERCEL_ENV === "preview"
        ? "preview"
        : "dev";
  const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local";

  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://cdn.maimaidx.app" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.maimaidx.app" />
      </head>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<div className="h-14 border-b border-border" />}>
          <SiteHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border/60 font-mono text-[11px] text-muted-foreground">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <span className="inline-flex items-center gap-1.5">
              <VercelIcon />
              {deployEnv} /
              <GitBranch aria-hidden className="size-3" />
              {commit}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <NextIcon />
              Next.JS {NEXT_VERSION} /
              <NodeIcon />
              {RUNTIME_VERSION}
            </span>
          </div>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
