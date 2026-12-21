import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { RefTableName, RefTableRow } from "@/lib/catalog/items";
import type { RegionId } from "@/lib/catalog/types";

export interface RefTableResult {
  region: RegionId;
  table: RefTableName;
  label: string;
  description: string;
  count: number;
  items: RefTableRow[];
}

function str(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const text = record.str ?? record.name ?? record.title;
    return text !== undefined ? String(text) : "—";
  }
  return String(value);
}

function pickItemName(row: RefTableRow): string {
  for (const key of ["icon", "title", "plate", "frame", "partner"]) {
    const value = row[key];
    if (value && typeof value === "object") {
      const name = (value as Record<string, unknown>).str;
      if (typeof name === "string" && name) return name;
    }
  }
  return str(row.name);
}

interface Column {
  label: string;
  render: (row: RefTableRow) => React.ReactNode;
  className?: string;
}

const COLUMNS: Record<RefTableName, Column[]> = {
  loginBonus: [
    { label: "ID", render: (row) => <span className="font-mono">{row.id ?? row.key}</span> },
    { label: "名称", render: (row) => str(row.name) },
    { label: "类型", render: (row) => str(row.bonusTypeName ?? row.bonusType) },
    { label: "itemID", render: (row) => <span className="font-mono">{str(row.itemID)}</span> },
    { label: "maxPoint", render: (row) => str(row.maxPoint) },
    {
      label: "对象",
      render: (row) =>
        str(row.partner ?? row.frame ?? row.plate ?? row.title ?? row.icon),
    },
    { label: "开放活动", render: (row) => str(row.openEvent) },
    { label: "网络开放", render: (row) => str(row.netOpen) },
  ],
  closeness: [
    { label: "ID", render: (row) => <span className="font-mono">{row.id ?? row.key}</span> },
    { label: "搭档", render: (row) => str(row.partner) },
    { label: "亲密度", render: (row) => str(row.closeness) },
    { label: "奖励类型", render: (row) => str(row.rewardTypeName ?? row.rewardType) },
    { label: "itemID", render: (row) => <span className="font-mono">{str(row.itemID)}</span> },
    { label: "奖励", render: (row) => pickItemName(row) },
  ],
  class: [
    { label: "ID", render: (row) => <span className="font-mono">{row.id ?? row.key}</span> },
    { label: "阶级", render: (row) => <span className="font-medium">{str(row.name)}</span> },
    { label: "起始点", render: (row) => str(row.startPoint) },
    { label: "降级点", render: (row) => str(row.downStartPoint) },
    { label: "升级点", render: (row) => str(row.upPoint) },
    { label: "同阶级胜", render: (row) => str(row.winSameClass) },
    { label: "同阶级负", render: (row) => str(row.loseSameClass) },
    { label: "上级胜", render: (row) => str(row.winUpperClass) },
    { label: "上级负", render: (row) => str(row.loseUpperClass) },
    { label: "下级胜", render: (row) => str(row.winLowerClass) },
    { label: "下级负", render: (row) => str(row.loseLowerClass) },
    { label: "Boss", render: (row) => str(row.boss) },
    { label: "NPC 基准", render: (row) => str(row.npcBase) },
  ],
};

export function RefTableView({ data }: { data: RefTableResult }) {
  const columns = COLUMNS[data.table] ?? COLUMNS.loginBonus;
  return (
    <div className="rounded-2xl border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">{data.label}</h2>
          <p className="text-xs text-muted-foreground">{data.description}</p>
        </div>
        <span className="text-xs text-muted-foreground">共 {data.count} 条</span>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.label}>{column.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((row) => (
              <TableRow key={row.key}>
                {columns.map((column) => (
                  <TableCell key={column.label} className={column.className}>
                    {column.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {data.items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">暂无数据</p>
        ) : null}
      </div>
    </div>
  );
}
