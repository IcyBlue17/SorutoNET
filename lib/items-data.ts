import {
  getKaleidx,
  getMaps,
  getRefTable,
  getTickets,
  ticketImageUrl,
  type RefTableName,
} from "@/lib/catalog/items";
import type { RegionId } from "@/lib/catalog/types";

export type ItemTab = "maps" | "tickets" | "kaleidx" | RefTableName;

export function itemsApiPath(tab: ItemTab, region: RegionId): string {
  switch (tab) {
    case "maps":
      return `/api/v1/items/maps?region=${region}&lite=1`;
    case "tickets":
      return `/api/v1/items/tickets?region=${region}`;
    case "kaleidx":
      return `/api/v1/items/kaleidx?region=${region}`;
    default:
      return `/api/v1/items/ref/${tab}?region=${region}`;
  }
}

export async function mapsLiteData(region: RegionId) {
  const maps = await getMaps(region);
  const lite = maps.map((map) => ({
    id: map.id,
    name: map.name,
    infoName: map.infoName,
    isCollabo: map.isCollabo,
    isInfinity: map.isInfinity,
    netOpenName: map.netOpenName,
    maxDistance: map.maxDistance,
    color: map.color,
    bonusMusic: map.bonusMusic ? { id: map.bonusMusic.id, str: map.bonusMusic.str } : undefined,
    infoImageUrl: map.infoImageUrl,
    imageUrl: map.imageUrl,
  }));
  return { region, count: lite.length, maps: lite };
}

export async function ticketsData(region: RegionId) {
  const tickets = await getTickets(region);
  return {
    region,
    count: tickets.length,
    tickets: tickets.map((ticket) => ({ ...ticket, imageUrl: ticketImageUrl(ticket) })),
  };
}

export async function kaleidxData(region: RegionId) {
  const gates = await getKaleidx(region);
  return { region, count: gates.length, gates };
}

export async function loadItemsTab(tab: ItemTab, region: RegionId): Promise<unknown> {
  switch (tab) {
    case "maps":
      return mapsLiteData(region);
    case "tickets":
      return ticketsData(region);
    case "kaleidx":
      return kaleidxData(region);
    default:
      return getRefTable(region, tab);
  }
}
