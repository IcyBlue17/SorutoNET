import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { ScalarApiDocs } from "@/components/scalar-api-docs";

export const metadata: Metadata = buildPageMetadata({
  title: "舞萌DX 开放 API 与名片 Badge 文档",
  description:
    "SorutoNET 舞萌DX（maimai DX）公开 REST API 文档与玩家名片 SVG Badge、称号绶带生成接口使用说明。",
  path: "/docs",
});

export default function DocsPage() {
  return <ScalarApiDocs />;
}
