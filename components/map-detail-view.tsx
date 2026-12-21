import Link from "next/link";
import { Gift, Map as MapIcon, Music2 } from "lucide-react";

import { CatalogImage } from "@/components/catalog-image";
import { TagBadge } from "@/components/badges";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MapDetail } from "@/lib/catalog/items";
import { regionLabel } from "@/lib/catalog/regions";
import type { MapTreasureRef, RegionId } from "@/lib/catalog/types";

const COLLECTION_REF_KINDS: Record<string, string> = {
  CharacterId: "chara",
  NamePlate: "plate",
  Frame: "frame",
  Title: "title",
  Icon: "icon",
  Partner: "partner",
};

interface MapDetailViewProps {
  map: MapDetail;
  musicTitles: Record<number, string>;
  region: RegionId;
  onOpenMusic?: (musicId: number) => void;
  onOpenCollection?: (kind: string, id: number) => void;
}

/** Shared map detail body used by the modal and the deep-link page. */
export function MapDetailView({
  map,
  musicTitles,
  region,
  onOpenMusic,
  onOpenCollection,
}: MapDetailViewProps) {
  const accent = map.color?.colorDark ?? map.color?.color ?? "#9ca3af";
  const treasures = [...(map.treasures ?? [])].sort(
    (a, b) => (a.distance ?? 0) - (b.distance ?? 0),
  );
  const taskMusics = map.taskMusics ?? [];
  const suffix = `?region=${region}`;

  const musicLabel = (musicId: number, fallback?: string) =>
    musicTitles[musicId] ?? fallback ?? `#${musicId}`;

  const MusicAction = ({
    musicId,
    label,
    className,
  }: {
    musicId: number;
    label: string;
    className?: string;
  }) =>
    onOpenMusic ? (
      <button
        type="button"
        onClick={() => onOpenMusic(musicId)}
        className={className ?? "text-left text-primary hover:underline"}
      >
        {label}
      </button>
    ) : (
      <Link href={`/music/${musicId}${suffix}`} className={className ?? "text-primary hover:underline"}>
        {label}
      </Link>
    );

  const refChipClass =
    "inline-flex items-center rounded-md border border-border/60 bg-neutral-50 px-2 py-1 text-xs text-neutral-800 transition-colors hover:border-neutral-400";

  const CollectionAction = ({
    kind,
    id,
    label,
  }: {
    kind: string;
    id: number;
    label: string;
  }) =>
    onOpenCollection ? (
      <button
        type="button"
        onClick={() => onOpenCollection(kind, id)}
        className={refChipClass}
      >
        {label}
      </button>
    ) : (
      <Link href={`/collections/${kind}/${id}${suffix}`} className={refChipClass}>
        {label}
      </Link>
    );

  const renderRef = (ref: MapTreasureRef, index: number) => {
    const field = ref.field ?? "";
    const kind = COLLECTION_REF_KINDS[field];
    if (kind) {
      return <CollectionAction key={index} kind={kind} id={ref.id} label={ref.str || `#${ref.id}`} />;
    }
    if (field === "MusicId") {
      return (
        <MusicAction
          key={index}
          musicId={ref.id}
          label={musicLabel(ref.id, ref.str)}
          className={refChipClass}
        />
      );
    }
    if (field === "Challenge") {
      const musicId = Math.floor(ref.id / 10);
      return (
        <MusicAction
          key={index}
          musicId={musicId}
          label={ref.str || musicLabel(musicId)}
          className={refChipClass}
        />
      );
    }
    if (field === "Gate") {
      return (
        <Link key={index} href={`/items?tab=kaleidx&region=${region}`} className={refChipClass}>
          {ref.str || `门 #${ref.id}`}
        </Link>
      );
    }
    if (field === "Present") {
      return (
        <span
          key={index}
          className="inline-flex items-center rounded-md border border-border/60 bg-neutral-50 px-2 py-1 text-xs text-muted-foreground"
        >
          {ref.str || "礼物"}
        </span>
      );
    }
    return (
      <span key={index} className="text-xs text-muted-foreground">
        {ref.str || `#${ref.id}`}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-border bg-neutral-50 p-6">
            <span
              className="absolute top-3 left-3 size-3 rounded-full border border-white"
              style={{ backgroundColor: accent }}
              title={map.color?.name ?? map.color?.str}
            />
            {map.imageUrl ? (
              <div className="size-40 max-w-full">
                <CatalogImage
                  src={map.imageUrl}
                  alt={map.name ?? `地图 ${map.id}`}
                  loading="eager"
                  sizes="160px"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-neutral-400">
                <MapIcon className="size-10" aria-hidden />
                <span className="text-xs">暂无地图图片</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <TagBadge>{regionLabel(region)}</TagBadge>
                {map.isCollabo ? <TagBadge>联动区域</TagBadge> : null}
                {map.isInfinity ? <TagBadge>无限</TagBadge> : null}
                {map.openEvent?.alwaysOpen ? <TagBadge>常时开放</TagBadge> : null}
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                {map.name || map.infoName || `地图 #${map.id}`}
              </h2>
              {map.infoName && map.name !== map.infoName ? (
                <p className="text-sm text-muted-foreground">{map.infoName}</p>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">地图 ID</dt>
                <dd className="font-mono">{map.id}</dd>
              </div>
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">区域颜色</dt>
                <dd className="flex items-center gap-1.5">
                  <span
                    className="inline-block size-3 rounded-full border border-neutral-300"
                    style={{ backgroundColor: accent }}
                  />
                  {map.color?.name ?? map.color?.str ?? "—"}
                </dd>
              </div>
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">最大距离</dt>
                <dd className="font-mono">{map.maxDistance ?? "—"}</dd>
              </div>
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">bonus 倍率</dt>
                <dd className="font-mono">
                  {map.bonusMusicMagnification !== undefined
                    ? `${map.bonusMusicMagnification / 10}%`
                    : "—"}
                </dd>
              </div>
              {map.island?.str ? (
                <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">岛屿</dt>
                  <dd>{map.island.str}</dd>
                </div>
              ) : null}
              {map.netOpenName?.str ? (
                <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">开放网络</dt>
                  <dd className="font-mono text-xs">{map.netOpenName.str}</dd>
                </div>
              ) : null}
              {map.openEvent?.name ? (
                <div className="col-span-2 rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">开放条件</dt>
                  <dd>{map.openEvent.name}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </div>

      {map.bonusMusic ? (
        <div className="rounded-xl border border-border p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Music2 className="size-4" />
            Bonus 曲：{map.bonusMusic.str ?? `#${map.bonusMusic.id}`}
          </h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(map.bonusMusic.musicIds ?? []).map((musicId) => (
              <MusicAction
                key={musicId}
                musicId={musicId}
                label={musicLabel(musicId)}
                className="rounded-md border border-border/60 bg-neutral-50 px-2 py-1 text-xs transition-colors hover:border-neutral-400"
              />
            ))}
          </div>
        </div>
      ) : null}

      {taskMusics.length > 0 ? (
        <div className="rounded-xl border border-border p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Music2 className="size-4" />
            课题曲
          </h3>
          <div className="mt-3 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>距离</TableHead>
                  <TableHead>乐曲</TableHead>
                  <TableHead>课题</TableHead>
                  <TableHead>解锁</TableHead>
                  <TableHead>可跳过</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {taskMusics.map((task, index) => (
                  <TableRow key={`${task.treasureId ?? index}-${task.musicId ?? index}`}>
                    <TableCell className="tabular-nums">{task.distance ?? "—"}</TableCell>
                    <TableCell>
                      {task.musicId ? (
                        <MusicAction
                          musicId={task.musicId}
                          label={musicLabel(task.musicId, task.name)}
                        />
                      ) : (
                        task.name ?? "—"
                      )}
                    </TableCell>
                    <TableCell>{task.challengeName || task.name || "—"}</TableCell>
                    <TableCell>{task.lockName ?? "—"}</TableCell>
                    <TableCell>{task.skippable ? "是" : "否"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-border p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Gift className="size-4" />
          跑图奖励（{treasures.length}）
        </h3>
        <div className="mt-3 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>距离</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>名称</TableHead>
                <TableHead>ID</TableHead>
                <TableHead>标记</TableHead>
                <TableHead>引用</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {treasures.map((treasure, index) => {
                const refs = treasure.refs ?? [];
                const musicRef = refs.find((ref) => ref.field === "MusicId" && ref.id);
                return (
                  <TableRow key={`${treasure.treasureId ?? index}-${index}`}>
                    <TableCell className="tabular-nums">{treasure.distance ?? "—"}</TableCell>
                    <TableCell>{treasure.treasureType || treasure.type || "—"}</TableCell>
                    <TableCell>
                      {musicRef ? (
                        <MusicAction
                          musicId={musicRef.id}
                          label={musicLabel(musicRef.id, treasure.itemName || treasure.name)}
                        />
                      ) : (
                        treasure.itemName || treasure.name || "—"
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{treasure.itemId ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {treasure.flag ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-80">
                      {refs.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {refs.map((ref, refIndex) => renderRef(ref, refIndex))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
