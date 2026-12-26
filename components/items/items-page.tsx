import { ItemsBrowser } from "@/components/items/items-browser";
import { resolveServerRegion } from "@/lib/catalog/region-server";
import { isItemTab, itemsApiPath, type ItemTab } from "@/lib/item-tabs";
import { loadItemsTab } from "@/lib/items-data";
import { spText, type SearchParamsRecord } from "@/lib/params";
import type { CatalogInitial } from "@/lib/query";

export async function ItemsPageContent({
  searchParams,
  initialTab,
}: {
  searchParams: Promise<SearchParamsRecord>;
  initialTab: ItemTab;
}) {
  const sp = await searchParams;
  const table = spText(sp, "table");
  const tabParam = spText(sp, "tab");
  const tab =
    tabParam && isItemTab(tabParam)
      ? tabParam
      : table && isItemTab(table)
        ? table
        : initialTab;
  const region = await resolveServerRegion(spText(sp, "region"));

  let initial: CatalogInitial<unknown> | undefined;
  try {
    initial = { path: itemsApiPath(tab, region), data: await loadItemsTab(tab, region) };
  } catch {
    initial = undefined;
  }

  return <ItemsBrowser initialTab={tab} initialRegion={region} initialData={initial} />;
}
