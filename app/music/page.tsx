import type { Metadata } from "next";
import { Suspense } from "react";

import { MusicBrowser, MusicBrowserSkeleton } from "@/components/music-browser";

export const metadata: Metadata = {
  title: "乐曲查询",
};

export default function MusicPage() {
  return (
    <Suspense fallback={<MusicBrowserSkeleton />}>
      <MusicBrowser />
    </Suspense>
  );
}
