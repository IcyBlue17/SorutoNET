"use client";

import { useRef, useState } from "react";
import { KeyRound, Music2 } from "lucide-react";

import { SongModal } from "@/components/song-modal";
import { LoadError } from "@/components/load-error";
import { TagBadge } from "@/components/badges";
import { prefetchCatalog, useCatalog } from "@/lib/client/catalog-cache";
import { useReveal } from "@/lib/client/use-reveal";
import { regionLabel } from "@/lib/catalog/regions";
import type { KaleidxGate, MusicRef, RegionId } from "@/lib/catalog/types";
import { itemsApiPath } from "@/lib/item-tabs";
import type { CatalogInitial } from "@/lib/query";

export interface KaleidxResponse {
  region: RegionId;
  count: number;
  gates: KaleidxGate[];
}

const GATE_TYPE_LABELS: Record<string, string> = {
  CenterTower: "中央塔",
  Boss: "Boss",
  LastBoss: "最终 Boss",
};

function MusicChips({
  musics,
  region,
  onOpen,
}: {
  musics: MusicRef[];
  region: RegionId;
  onOpen: (id: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {musics.map((music) => (
        <button
          key={music.id}
          type="button"
          onClick={() => onOpen(music.id)}
          onPointerEnter={() => prefetchCatalog(`/api/v1/music/${music.id}?region=${region}`)}
          onFocus={() => prefetchCatalog(`/api/v1/music/${music.id}?region=${region}`)}
          className="rounded border border-border/60 bg-neutral-50 px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-neutral-400 hover:text-neutral-900"
        >
          {music.name ?? `#${music.id}`}
        </button>
      ))}
    </div>
  );
}

export function KaleidxPanel({
  region,
  initial,
}: {
  region: RegionId;
  initial?: CatalogInitial<KaleidxResponse>;
}) {
  const { data, error, retry } = useCatalog<KaleidxResponse>(
    itemsApiPath("kaleidx", region),
    initial,
  );
  const [songId, setSongId] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useReveal(listRef, data ? `${region}:${data.gates.length}` : "empty", Boolean(initial));

  if (error) {
    return <LoadError message={error} onRetry={retry} />;
  }

  if (!data) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-44 animate-pulse rounded-2xl border border-border bg-neutral-50" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">
        {regionLabel(region)} · {data.gates.length} 个门
      </p>
      <div ref={listRef} className="space-y-4">
        {data.gates.map((gate) => {
          const keyInfo = gate.key;
          const conditionMusics = keyInfo?.condition?.musicIds ?? [];
          const course = gate.course;
          return (
            <section
              key={gate.id}
              data-reveal
              className="space-y-3 border-b border-border pb-5 last:border-b-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-base font-medium">
                  <span className="grid size-8 place-items-center rounded-lg bg-neutral-100 font-mono text-xs text-neutral-900">
                    {gate.id}
                  </span>
                  {gate.name ?? `门 ${gate.id}`}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {gate.type && GATE_TYPE_LABELS[gate.type] ? (
                    <TagBadge>{GATE_TYPE_LABELS[gate.type]}</TagBadge>
                  ) : null}
                  {gate.releaseTag ? <TagBadge>{gate.releaseTag}</TagBadge> : null}
                  {gate.netOpen ? <TagBadge>{gate.netOpen}</TagBadge> : null}
                  {gate.alwaysOpen ? <TagBadge>常时开放</TagBadge> : null}
                </div>
              </div>
              <div className="space-y-4">
                {keyInfo ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <KeyRound className="size-4 text-amber-600" />
                      <span className="font-medium">{keyInfo.name ?? "钥匙"}</span>
                      {keyInfo.conditionName ? (
                        <span className="text-xs text-muted-foreground">
                          {keyInfo.conditionName}
                        </span>
                      ) : null}
                    </div>
                    {conditionMusics.length > 0 ? (
                      <details>
                        <summary className="cursor-pointer text-xs text-muted-foreground">
                          达成条件乐曲（{conditionMusics.length}）
                        </summary>
                        <div className="mt-2 max-h-56 overflow-y-auto">
                          <MusicChips musics={conditionMusics} region={region} onOpen={setSongId} />
                        </div>
                      </details>
                    ) : null}
                  </div>
                ) : null}

                {course ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Music2 className="size-4" />
                      <span className="font-medium">{course.name ?? "组曲"}</span>
                      {course.iconName ? (
                        <span className="text-xs text-muted-foreground">
                          {course.iconName}
                        </span>
                      ) : null}
                      {course.clearMessage ? <TagBadge>{course.clearMessage}</TagBadge> : null}
                    </div>
                    {course.getMusic ? (
                      <p className="text-xs text-muted-foreground">
                        通关奖励：
                        <button
                          type="button"
                          onClick={() => setSongId(course.getMusic!.id)}
                          onPointerEnter={() =>
                            prefetchCatalog(
                              `/api/v1/music/${course.getMusic!.id}?region=${region}`,
                            )
                          }
                          className="text-neutral-900 underline-offset-2 hover:underline"
                        >
                          {course.getMusic.name ?? `#${course.getMusic.id}`}
                        </button>
                      </p>
                    ) : null}
                    <div className="grid gap-2 lg:grid-cols-3">
                      {(course.slots ?? []).map((slot, index) => (
                        <div key={`${slot.group ?? index}-${slot.name ?? index}`}>
                          <p className="mb-1.5 text-xs font-medium">
                            {slot.name ?? `第 ${index + 1} 曲`}
                          </p>
                          <details>
                            <summary className="cursor-pointer text-[11px] text-muted-foreground">
                              可选乐曲（{slot.musics?.length ?? 0}）
                            </summary>
                            <div className="mt-2 max-h-48 overflow-y-auto">
                              <MusicChips
                                musics={slot.musics ?? []}
                                region={region}
                                onOpen={setSongId}
                              />
                            </div>
                          </details>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>

      {songId !== null ? (
        <SongModal region={region} songId={songId} onClose={() => setSongId(null)} />
      ) : null}
    </div>
  );
}
