export type RegionId = "sdgb" | "sdga";

export interface V3RootManifest {
  schemaVersion: number;
  generatedAt?: string;
  revision: string;
  media?: {
    dir?: string;
    files?: number;
    index?: { path: string; sha256: string; count?: number };
  };
  audio?: { files?: number; dir?: string };
  regions: Record<
    string,
    {
      revision: string;
      manifestPath: string;
      sha256: string;
      bytes?: number;
    }
  >;
}

export interface V3ModuleSpec {
  path: string;
  sha256: string;
  bytes?: number;
  gzipBytes?: number;
  brotliBytes?: number;
  count?: number;
}

export interface V3PartitionManifest {
  schemaVersion: number;
  region: string;
  revision: string;
  generatedAt?: string;
  collectionPattern?: string;
  jacketPattern?: string;
  audioPattern?: string;
  media?: { files?: number; sharedPool?: string };
  sources?: Array<Record<string, unknown>>;
  modules: Record<string, V3ModuleSpec>;
}

/* ------------------------------------------------------------------ */
/* Collections (plate / title / icon / chara / partner / frame)        */
/* ------------------------------------------------------------------ */

export interface CollectionDetail {
  name?: string;
  genre?: string;
  eventName?: string;
  releaseTagName?: string;
  normText?: string;
  rareType?: string;
  isDefault?: boolean;
  /** FrameData.isEffect: the frame is drawn by the FX_Frame shader. */
  isEffect?: boolean;
  eventId?: number;
  alwaysOpen?: boolean;
}

export interface CollectionRawItem {
  id: number | string;
  name?: string;
  detail?: CollectionDetail;
}

export interface CollectionModule {
  kind?: string;
  count?: number;
  items?: CollectionRawItem[];
  extraDetails?: Record<string, CollectionDetail>;
}

export type TitleRarity = "normal" | "bronze" | "silver" | "gold" | "rainbow";

export interface CollectionFrameEffect {
  mask: string;
  pattern: string;
  ramp: string;
}

export interface CollectionEntry {
  kind: string;
  id: number;
  name: string;
  imageUrl: string | null;
  detail: CollectionDetail | null;
  /** Present on frame entries whose FrameData.isEffect is true. */
  effect?: CollectionFrameEffect;
  /** Default blank frame (id 0/1): URL of the cabinet's animated default background. */
  defaultBackground?: string;
  rarity: TitleRarity;
  isPseudo: boolean;
  isDefault: boolean;
}

/* ------------------------------------------------------------------ */
/* Music                                                               */
/* ------------------------------------------------------------------ */

export interface MusicVersion {
  id: number;
  title: string;
  version: number;
}

export interface ChartNotes {
  tap?: number;
  hold?: number;
  slide?: number;
  touch?: number;
  break?: number;
  total?: number;
}

export interface SongChart {
  difficulty: number;
  level: string;
  levelDecimal?: number;
  constant?: number;
  levelValue?: number | null;
  version?: number;
  designer?: string;
  maxNotes?: number;
  notes?: ChartNotes;
  isBuddy?: boolean;
}

export interface SongRaw {
  id: number;
  musicId: number;
  songId: number;
  title: string;
  artist?: string;
  genre?: string;
  type?: string;
  bpm?: number;
  version?: number;
  lockType?: number;
  lockName?: string;
  disabled?: boolean;
  eventId?: number;
  eventName?: string;
  alwaysOpen?: boolean;
  jacket?: string;
  audio?: string;
  charts?: SongChart[];
}

export interface MusicModule {
  region?: string;
  count?: number;
  versions?: MusicVersion[];
  songs?: SongRaw[];
}

export interface AliasModule {
  count?: number;
  items?: Record<string, string[]>;
}

export interface ChartModuleEntry {
  difficulty: number;
  level: number | string;
  levelDecimal?: number;
  constant?: number;
  files?: string[];
  filesSha256?: string[];
  levelValue?: number;
  maxNotes?: number;
  designer?: string;
  bpmMin?: number;
  bpmMax?: number;
  durationSec?: number;
  notes?: ChartNotes;
  combinedNotes?: ChartNotes;
  isBuddy?: boolean;
}

export interface ChartModuleSong {
  id: number;
  name?: string;
  charts?: Record<string, ChartModuleEntry>;
  bpm?: number;
  utagePlayStyle?: string;
  utageKanjiName?: string;
}

export interface ChartsModule {
  count?: number;
  items?: Record<string, ChartModuleSong>;
}

export interface SongChartDetail extends SongChart {
  versionTitle?: string;
  notes?: ChartNotes;
  combinedNotes?: ChartNotes;
  bpmMin?: number;
  bpmMax?: number;
  durationSec?: number;
  files?: string[];
  filesSha256?: string[];
  isBuddy?: boolean;
}

export interface SongDetail {
  id: number;
  musicId: number;
  songId: number;
  title: string;
  artist: string;
  genre: string;
  type: string;
  bpm?: number;
  version?: number;
  versionTitle?: string;
  lockType?: number;
  lockName?: string;
  disabled: boolean;
  eventName?: string;
  alwaysOpen?: boolean;
  jacketUrl: string | null;
  audioUrl: string | null;
  aliases: string[];
  charts: SongChartDetail[];
  maxConstant: number | null;
}

/* ------------------------------------------------------------------ */
/* Maps                                                                */
/* ------------------------------------------------------------------ */

export interface MapTreasureRef {
  field?: string;
  id: number;
  str?: string;
}

export interface MapTreasure {
  distance?: number;
  flag?: string;
  subParam1?: number;
  subParam2?: number;
  treasureId?: number;
  name?: string;
  type?: string;
  treasureType?: string;
  itemId?: number;
  itemName?: string;
  numeric?: number;
  refs?: MapTreasureRef[];
}

export interface MapTaskMusic {
  treasureId?: number;
  treasureType?: string;
  distance?: number;
  musicId?: number;
  name?: string;
  challengeId?: number;
  challengeName?: string;
  lockType?: number;
  lockName?: string;
  skippable?: boolean;
}

export interface MapEntry {
  id: number;
  name?: string;
  bonusMusicMagnification?: number;
  maxDistance?: number;
  infoName?: string;
  isCollabo?: boolean;
  isInfinity?: boolean;
  island?: { id: number; str?: string };
  netOpenName?: { id: number; str?: string };
  color?: {
    id?: number;
    str?: string;
    name?: string;
    color?: string;
    colorDark?: string;
    group?: { id: number; str?: string };
  };
  bonusMusic?: { id: number; str?: string; musicIds?: number[] };
  openEvent?: { id: number; name?: string; alwaysOpen?: boolean };
  treasures?: MapTreasure[];
  taskMusics?: MapTaskMusic[];
  images?: Record<string, string>;
  infoImage?: string;
}

export interface MapsModule {
  count?: number;
  maps?: Record<string, MapEntry>;
}

/* ------------------------------------------------------------------ */
/* Tickets                                                             */
/* ------------------------------------------------------------------ */

export interface TicketEntry {
  id: number;
  name?: string;
  detail?: string;
  kind?: string;
  areaPercent?: number;
  charaMagnification?: number;
  creditNum?: number;
  maxCount?: number;
  isMoney?: boolean;
  icon?: string;
  image?: string;
}

export interface TicketsModule {
  count?: number;
  items?: Record<string, TicketEntry>;
}

/* ------------------------------------------------------------------ */
/* KALEIDXSCOPE                                                        */
/* ------------------------------------------------------------------ */

export interface MusicRef {
  id: number;
  name?: string;
}

export interface KaleidxGate {
  id: number;
  name?: string;
  type?: string;
  positionId?: number;
  designDataId?: number;
  releaseTag?: string;
  netOpen?: string;
  eventId?: number;
  alwaysOpen?: boolean;
  key?: {
    id?: number;
    name?: string;
    conditionName?: string;
    condition?: { musicIds?: MusicRef[] };
  };
  course?: {
    id?: number;
    name?: string;
    keyName?: string;
    getMusic?: MusicRef;
    iconName?: string;
    clearMessage?: string;
    slots?: Array<{ group?: number; name?: string; musics?: MusicRef[] }>;
  };
}

export interface KaleidxModule {
  count?: number;
  gates?: Record<string, KaleidxGate>;
}

/* ------------------------------------------------------------------ */
/* Reference tables                                                    */
/* ------------------------------------------------------------------ */

export interface RefTableModule {
  count?: number;
  items?: Record<string, Record<string, unknown>>;
}
