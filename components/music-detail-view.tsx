import { Clock3, Download, Gauge, Headphones, Music2, Users } from "lucide-react";

import { AudioPlayer } from "@/components/audio-player";
import { CatalogImage } from "@/components/catalog-image";
import { DifficultyBadge, MusicTypeBadge, TagBadge } from "@/components/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChartNotes, RegionId, SongDetail } from "@/lib/catalog/types";

function NotesGrid({ notes, title }: { notes: ChartNotes; title?: string }) {
  const items: Array<[string, number | undefined]> = [
    ["TAP", notes.tap],
    ["HOLD", notes.hold],
    ["SLIDE", notes.slide],
    ["TOUCH", notes.touch],
    ["BREAK", notes.break],
    ["TOTAL", notes.total],
  ];
  return (
    <div>
      {title ? <p className="mb-1.5 text-xs text-muted-foreground">{title}</p> : null}
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border/60 bg-neutral-50 px-2 py-1.5">
            <dt className="text-[10px] tracking-wide text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium tabular-nums">
              {value !== undefined ? value.toLocaleString("zh-CN") : "—"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function formatDuration(seconds?: number): string | null {
  if (seconds === undefined || !Number.isFinite(seconds)) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface MusicDetailViewProps {
  song: SongDetail;
  region: RegionId;
}

/** Shared song detail body used by the modal and the deep-link page. */
export function MusicDetailView({ song, region }: MusicDetailViewProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border p-4 sm:p-5">
        <div className="grid items-start gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
          <div className="mx-auto w-40 overflow-hidden rounded-xl border border-border bg-neutral-50 sm:mx-0">
            <div className="aspect-square">
              <CatalogImage src={song.jacketUrl} alt={song.title} loading="eager" sizes="160px" />
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <MusicTypeBadge type={song.type} />
                {song.versionTitle ? <TagBadge>{song.versionTitle}</TagBadge> : null}
                {song.genre ? <TagBadge>{song.genre}</TagBadge> : null}
                {song.disabled ? (
                  <TagBadge className="border-destructive/40 text-destructive">已下架</TagBadge>
                ) : null}
                {song.alwaysOpen ? <TagBadge>常时开放</TagBadge> : null}
              </div>
              <h2 className="text-xl font-semibold tracking-tight break-words">{song.title}</h2>
              <p className="text-sm text-muted-foreground">{song.artist || "—"}</p>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">musicId</dt>
                <dd className="font-mono">{song.musicId}</dd>
              </div>
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">songId</dt>
                <dd className="font-mono">{song.songId}</dd>
              </div>
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Gauge className="size-3" />
                  BPM
                </dt>
                <dd className="font-mono">{song.bpm ?? "—"}</dd>
              </div>
              <div className="rounded-lg border border-border/60 bg-neutral-50 px-3 py-2">
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Music2 className="size-3" />
                  最高定数
                </dt>
                <dd className="font-mono">
                  {song.maxConstant !== null ? song.maxConstant.toFixed(1) : "—"}
                </dd>
              </div>
            </dl>

            {song.aliases.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">社区别名</p>
                <div className="flex flex-wrap gap-1.5">
                  {song.aliases.map((alias) => (
                    <span
                      key={alias}
                      className="rounded-md border border-border/60 bg-neutral-50 px-2 py-0.5 text-xs"
                    >
                      {alias}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {song.eventName || song.lockName ? (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {song.eventName ? <span>活动：{song.eventName}</span> : null}
                {song.lockName ? <span>解锁：{song.lockName}</span> : null}
              </div>
            ) : null}

            {song.audioUrl ? (
              <AudioPlayer key={song.audioUrl} src={song.audioUrl} title={`${song.title} 试听`} />
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                <Headphones className="size-4" />
                无试听音频
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h3 className="text-base font-semibold tracking-tight">谱面详情</h3>
          <span className="text-xs text-muted-foreground">{song.charts.length} 个难度</span>
        </div>

        {song.charts.length === 0 ? (
          <p className="rounded-xl border border-border p-8 text-center text-sm text-muted-foreground">
            该乐曲暂无谱面数据。
          </p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {song.charts.map((chart) => {
              const displayConstant = chart.levelValue ?? chart.constant ?? null;
              const duration = formatDuration(chart.durationSec);
              const notes = chart.notes;
              return (
                <Card key={chart.difficulty} className="overflow-hidden bg-white">
                  <CardHeader className="border-b border-border/50 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <DifficultyBadge
                          difficulty={chart.difficulty}
                          level={chart.level}
                          constant={displayConstant}
                        />
                        {chart.isBuddy ? (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
                            title="Buddy 双人谱面"
                          >
                            <Users className="size-3.5" />
                            双人
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {duration ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="size-3.5" />
                            {duration}
                          </span>
                        ) : null}
                        {chart.maxNotes ? <span>最大连击 {chart.maxNotes}</span> : null}
                      </div>
                    </div>
                    <CardTitle className="mt-1 text-sm font-normal text-muted-foreground">
                      {chart.designer ? `谱师：${chart.designer}` : "谱师未知"}
                      {chart.versionTitle
                        ? ` · 版本 ${chart.versionTitle}`
                        : chart.version !== undefined
                          ? ` · 版本 ${chart.version}`
                          : ""}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-3">
                    {notes ? <NotesGrid notes={notes} /> : null}
                    {chart.combinedNotes ? (
                      <NotesGrid notes={chart.combinedNotes} title="双人合计物量" />
                    ) : null}
                    {!notes && !chart.combinedNotes ? (
                      <p className="text-xs text-muted-foreground">暂无物量统计</p>
                    ) : null}

                    {chart.bpmMin !== undefined || chart.bpmMax !== undefined ? (
                      <p className="text-xs text-muted-foreground">
                        BPM：
                        <span className="font-mono text-foreground/80">
                          {chart.bpmMin ?? "?"} – {chart.bpmMax ?? "?"}
                        </span>
                      </p>
                    ) : null}

                    {chart.files && chart.files.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {chart.files.map((file, index) => (
                          <a
                            key={file}
                            href={`/api/v1/chart-file?region=${region}&path=${encodeURIComponent(file)}`}
                            download
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 transition-colors hover:bg-neutral-100"
                          >
                            <Download className="size-3.5" />
                            {chart.files!.length > 1 ? `下载谱面 ${index + 1}` : "下载谱面 .ma2"}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
