import type { TitleRarity } from "./types";

export interface CollectionKindConfig {
  /** Folder under `/assets/xml/` and `v3/media/`. */
  folder: string;
  /** Capitalised class name used in XML/image filenames. */
  className: string;
  /** Chinese display label. */
  label: string;
  /** One-line description. */
  description: string;
  /** Game `itemKind`. */
  itemKind: number;
  /** Titles are text only. */
  hasImage: boolean;
  /** Width / height of the published WebP image. */
  imageAspect: number;
  /** Whether a rarity badge applies. */
  hasRarity: boolean;
}

export const COLLECTION_KINDS: Record<string, CollectionKindConfig> = {
  plate: {
    folder: "plate",
    className: "Plate",
    label: "姓名框",
    description: "玩家名片上的姓名框",
    itemKind: 1,
    hasImage: true,
    imageAspect: 720 / 116,
    hasRarity: false,
  },
  title: {
    folder: "title",
    className: "Title",
    label: "称号",
    description: "玩家名片上显示的称号",
    itemKind: 2,
    hasImage: false,
    imageAspect: 1,
    hasRarity: true,
  },
  icon: {
    folder: "icon",
    className: "Icon",
    label: "头像",
    description: "玩家头像",
    itemKind: 3,
    hasImage: true,
    imageAspect: 1,
    hasRarity: false,
  },
  chara: {
    folder: "chara",
    className: "Chara",
    label: "旅行伙伴",
    description: "跑图时同行的旅行伙伴",
    itemKind: 9,
    hasImage: true,
    imageAspect: 1,
    hasRarity: false,
  },
  partner: {
    folder: "partner",
    className: "Partner",
    label: "搭档",
    description: "陪伴游玩并提供语音的搭档",
    itemKind: 10,
    hasImage: true,
    imageAspect: 1,
    hasRarity: false,
  },
  frame: {
    folder: "frame",
    className: "Frame",
    label: "背景框",
    description: "玩家名片的背景框",
    itemKind: 11,
    hasImage: true,
    imageAspect: 1080 / 452,
    hasRarity: false,
  },
};

export const COLLECTION_KIND_ORDER = [
  "plate",
  "title",
  "icon",
  "chara",
  "partner",
  "frame",
] as const;

export function isCollectionKind(kind: string): boolean {
  return Object.prototype.hasOwnProperty.call(COLLECTION_KINDS, kind);
}

export function collectionKindConfig(kind: string): CollectionKindConfig | null {
  return COLLECTION_KINDS[kind] ?? null;
}

export function pad6(id: number): string {
  return String(id).padStart(6, "0");
}

/** Same rule as PRiSMKit: look for a colour word in `rareType` (and genre). */
export function parseRarity(rareType?: string | null, genre?: string | null): TitleRarity {
  const text = `${rareType ?? ""} ${genre ?? ""}`.toUpperCase();
  if (text.includes("RAINBOW")) return "rainbow";
  if (text.includes("GOLD")) return "gold";
  if (text.includes("SILVER")) return "silver";
  if (text.includes("BRONZE")) return "bronze";
  return "normal";
}

export const RARITY_LABELS: Record<TitleRarity, string> = {
  normal: "普通",
  bronze: "铜",
  silver: "银",
  gold: "金",
  rainbow: "彩虹",
};

export const DIFFICULTY_LABELS: Record<number, string> = {
  0: "BASIC",
  1: "ADVANCED",
  2: "EXPERT",
  3: "MASTER",
  4: "Re:MASTER",
  10: "宴",
};

export const DIFFICULTY_COLORS: Record<number, string> = {
  0: "bg-emerald-50 text-emerald-700 border-emerald-200",
  1: "bg-amber-50 text-amber-700 border-amber-200",
  2: "bg-rose-50 text-rose-700 border-rose-200",
  3: "bg-purple-50 text-purple-700 border-purple-200",
  4: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
  10: "bg-orange-50 text-orange-700 border-orange-200",
};

export function difficultyLabel(diff: number): string {
  return DIFFICULTY_LABELS[diff] ?? `难度 ${diff}`;
}

export const MUSIC_TYPE_LABELS: Record<string, string> = {
  standard: "标准",
  dx: "DX",
  utage: "宴",
};

export function musicTypeLabel(type?: string): string {
  return MUSIC_TYPE_LABELS[type ?? ""] ?? type ?? "";
}

export const CLASS_LABELS: string[] = [
  "B5",
  "B4",
  "B3",
  "B2",
  "B1",
  "A5",
  "A4",
  "A3",
  "A2",
  "A1",
  "S5",
  "S4",
  "S3",
  "S2",
  "S1",
  "SS5",
  "SS4",
  "SS3",
  "SS2",
  "SS1",
  "SSS5",
  "SSS4",
  "SSS3",
  "SSS2",
  "SSS1",
  "LEGEND",
];

export const DAN_LABELS: string[] = [
  "初学者",
  "初段",
  "二段",
  "三段",
  "四段",
  "五段",
  "六段",
  "七段",
  "八段",
  "九段",
  "十段",
  "真传",
  "真初段",
  "真二段",
  "真三段",
  "真四段",
  "真五段",
  "真六段",
  "真七段",
  "真八段",
  "真九段",
  "真十段",
  "真皆传",
  "里皆传",
];

const LOCK_LABELS: Record<string, string> = {
  Unlock: "无需解锁",
  Lock: "需解锁",
  Challenge: "完美挑战",
};

export function lockLabel(name?: string): string {
  if (!name) return "—";
  return LOCK_LABELS[name] ?? name;
}
