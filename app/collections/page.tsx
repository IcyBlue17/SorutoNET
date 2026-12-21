import { redirect } from "next/navigation";

import { parseRegion } from "@/lib/catalog/regions";
import { spText } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const region = parseRegion(spText(sp, "region"));
  redirect(`/?region=${region}`);
}
