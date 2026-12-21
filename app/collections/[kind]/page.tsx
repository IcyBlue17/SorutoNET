import { notFound, redirect } from "next/navigation";

import { isCollectionKind } from "@/lib/catalog/kinds";
import { parseRegion } from "@/lib/catalog/regions";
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
  const region = parseRegion(spText(sp, "region"));
  const q = spText(sp, "q");
  const search = new URLSearchParams();
  search.set("region", region);
  search.set("kind", kind);
  if (q) search.set("q", q);
  redirect(`/?${search.toString()}`);
}
