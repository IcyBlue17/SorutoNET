import type { Metadata } from "next";
import { Suspense } from "react";

import { BadgeGenerator, BadgeGeneratorSkeleton } from "@/components/badge/badge-generator";
import { JsonLd } from "@/components/json-ld";
import { Toaster } from "@/components/ui/sonner";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";

const DESCRIPTION =
  "在线制作舞萌DX（maimai DX）玩家名片 Badge：自由选择姓名框、角色头像、称号、背景框、CLASS 与段位，实时预览并生成可直接嵌入 Markdown / HTML 的名片图片链接。";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 玩家名片 Badge 生成器",
  description: DESCRIPTION,
  path: "/badge",
  keywords: [
    "舞萌DX 名片",
    "舞萌DX 名片生成器",
    "Badge 生成器",
    "玩家名片",
    "maimai DX card generator",
  ],
});

export default function BadgePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "舞萌DX 玩家名片 Badge 生成器",
          url: `${SITE_URL}/badge`,
          applicationCategory: "Utilities",
          operatingSystem: "Web",
          inLanguage: "zh-CN",
          description: DESCRIPTION,
        }}
      />
      <Suspense fallback={<BadgeGeneratorSkeleton />}>
        <BadgeGenerator />
      </Suspense>
      <Toaster position="bottom-right" />
    </>
  );
}
