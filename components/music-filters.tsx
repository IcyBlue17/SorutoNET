"use client";

import { RotateCcw, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { difficultyLabel, musicTypeLabel } from "@/lib/catalog/kinds";
import type { MusicFacets } from "@/lib/catalog/music";
import {
  DEFAULT_MUSIC_FILTERS,
  type MusicFilterValues,
} from "@/lib/music-query";

const selectClass =
  "h-9 w-full rounded-xl border border-border bg-white px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

interface MusicFiltersProps {
  facets: MusicFacets;
  values: MusicFilterValues;
  onChange: (patch: Partial<MusicFilterValues>) => void;
}

export function MusicFilters({ facets, values, onChange }: MusicFiltersProps) {
  const hasActive = Object.entries(values).some(([key, value]) =>
    key === "versionScope" ? value === "song" : Boolean(value),
  );

  function commitConstant(field: "minConstant" | "maxConstant", raw: string) {
    const trimmed = raw.trim();
    const current = field === "minConstant" ? values.minConstant : values.maxConstant;
    if (trimmed === current) return;
    if (trimmed !== "" && !Number.isFinite(Number(trimmed))) return;
    onChange(field === "minConstant" ? { minConstant: trimmed } : { maxConstant: trimmed });
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const q = form.get("q");
        const min = form.get("minConstant");
        const max = form.get("maxConstant");
        const normalizeConstant = (value: FormDataEntryValue | null): string => {
          const trimmed = typeof value === "string" ? value.trim() : "";
          if (!trimmed) return "";
          return Number.isFinite(Number(trimmed)) ? trimmed : "";
        };
        onChange({
          q: typeof q === "string" ? q.trim() : "",
          minConstant: normalizeConstant(min),
          maxConstant: normalizeConstant(max),
        });
      }}
    >
      <div className="relative mx-auto w-full max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          key={values.q}
          name="q"
          defaultValue={values.q}
          placeholder="搜索曲名、别名、曲师或 ID"
          enterKeyHint="search"
          aria-label="搜索乐曲"
          className="h-12 w-full rounded-2xl border border-neutral-900/80 bg-white pr-4 pl-11 text-sm text-neutral-900 outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-neutral-900/10"
        />
        <button type="submit" className="sr-only">
          搜索
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>类型</span>
          <select
            aria-label="乐曲类型"
            className={selectClass}
            value={values.type}
            onChange={(event) => onChange({ type: event.target.value })}
          >
            <option value="">全部类型</option>
            {facets.types.map((item) => (
              <option key={item.name} value={item.name}>
                {musicTypeLabel(item.name)}（{item.count}）
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>难度</span>
          <select
            aria-label="难度"
            className={selectClass}
            value={values.difficulty}
            onChange={(event) => onChange({ difficulty: event.target.value })}
          >
            <option value="">全部难度</option>
            {facets.difficulties.map((diff) => (
              <option key={diff} value={diff}>
                {difficultyLabel(diff)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>等级</span>
          <select
            aria-label="等级"
            className={selectClass}
            value={values.level}
            onChange={(event) => onChange({ level: event.target.value })}
          >
            <option value="">全部等级</option>
            {facets.levels.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>版本</span>
          <select
            aria-label="版本"
            className={selectClass}
            value={values.version}
            onChange={(event) => onChange({ version: event.target.value })}
          >
            <option value="">全部版本</option>
            {[...facets.versions].reverse().map((item) => (
              <option key={item.version} value={item.version}>
                {item.title}（{item.count}）
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>版本范围</span>
          <select
            aria-label="版本范围"
            className={selectClass}
            value={values.versionScope === "song" ? "song" : "chart"}
            onChange={(event) =>
              onChange({ versionScope: event.target.value === "song" ? "song" : "" })
            }
          >
            <option value="chart">按谱面新增版本</option>
            <option value="song">按乐曲首次版本</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>分类</span>
          <select
            aria-label="分类"
            className={selectClass}
            value={values.genre}
            onChange={(event) => onChange({ genre: event.target.value })}
          >
            <option value="">全部分类</option>
            {facets.genres.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}（{item.count}）
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>排序</span>
          <select
            aria-label="排序"
            className={selectClass}
            value={values.sort || (values.q ? "relevance" : "musicId")}
            onChange={(event) => onChange({ sort: event.target.value })}
          >
            <option value="relevance">相关度</option>
            <option value="musicId">musicId</option>
            <option value="title">曲名</option>
            <option value="constant">最高定数</option>
            <option value="version">版本</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>最低定数</span>
          <Input
            key={`min-${values.minConstant}`}
            name="minConstant"
            defaultValue={values.minConstant}
            inputMode="decimal"
            placeholder="如 13.0"
            aria-label="最低定数"
            onBlur={(event) => commitConstant("minConstant", event.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>最高定数</span>
          <Input
            key={`max-${values.maxConstant}`}
            name="maxConstant"
            defaultValue={values.maxConstant}
            inputMode="decimal"
            placeholder="如 14.9"
            aria-label="最高定数"
            onBlur={(event) => commitConstant("maxConstant", event.target.value)}
          />
        </label>

        <div className="col-span-2 flex items-end justify-end sm:col-span-1 lg:col-span-2 xl:col-span-4">
          <Button
            type="button"
            variant={hasActive ? "outline" : "ghost"}
            size="sm"
            disabled={!hasActive}
            onClick={() => onChange(DEFAULT_MUSIC_FILTERS)}
          >
            <RotateCcw className="size-3.5" />
            重置筛选
          </Button>
        </div>
      </div>
    </form>
  );
}
