import { notFound, redirect } from "next/navigation";

import { isCollectionKind } from "@/lib/catalog/kinds";
import { spText } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function CollectionKindPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { kind } = await params;
  if (!isCollectionKind(kind)) notFound();
  const sp = await searchParams;
  const q = spText(sp, "q");
  redirect(q ? `/?kind=${kind}&q=${encodeURIComponent(q)}` : `/?kind=${kind}`);
}
