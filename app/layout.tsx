import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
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
  title: {
    default: "SorutoNET",
    template: "%s · SorutoNET",
  },
  description: "舞萌 DX 收藏品、物品与乐曲查询",
};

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
        <link rel="dns-prefetch" href="https://cdn.maimaidx.app" />
      </head>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <Suspense fallback={<div className="h-14 border-b border-border" />}>
            <SiteHeader />
          </Suspense>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-border/60 py-4 text-center font-mono text-[11px] text-muted-foreground">
            {deployEnv} / {commit}
          </footer>
          <Toaster position="bottom-right" />
          <Analytics />
          <SpeedInsights />
        </TooltipProvider>
      </body>
    </html>
  );
}
