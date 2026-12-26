export type ItemTab =
  | "maps"
  | "tickets"
  | "kaleidx"
  | "loginBonus"
  | "closeness"
  | "class";

export const ITEM_TABS: Array<{ key: ItemTab; label: string }> = [
  { key: "maps", label: "地图" },
  { key: "tickets", label: "功能票" },
  { key: "kaleidx", label: "KALEIDXSCOPE" },
  { key: "loginBonus", label: "签到奖励" },
  { key: "closeness", label: "亲密度奖励" },
  { key: "class", label: "阶级表" },
];

export function isItemTab(value: string): value is ItemTab {
  return ITEM_TABS.some((tab) => tab.key === value);
}

export function itemsApiPath(tab: ItemTab, region: string): string {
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
