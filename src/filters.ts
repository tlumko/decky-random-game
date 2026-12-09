export type InstalledFilter = "all" | "installed" | "not_installed";
export type SourceFilter = "all" | "steam" | "other";
export type FamilyFilter = "all" | "own" | "family";
export type PlaytimeFilter =
  | "all"
  | "never_played"
  | "more_than"
  | "less_than"
  | "prefer_less"
  | "prefer_more";

export interface GameFilters {
  installed: InstalledFilter;
  source: SourceFilter;
  family: FamilyFilter;
  collectionId: string;
  playtime: PlaytimeFilter;
  minPlaytimeHours: number;
  maxPlaytimeHours: number;
}

export const MIN_PLAYTIME_HOURS = 1;
export const MAX_PLAYTIME_HOURS = 100;

export const DEFAULT_FILTERS: GameFilters = {
  installed: "all",
  source: "all",
  family: "all",
  collectionId: "",
  playtime: "all",
  minPlaytimeHours: 20,
  maxPlaytimeHours: 1,
};

const STORAGE_KEY = "decky-random-game:filters";

const INSTALLED_VALUES = new Set<InstalledFilter>([
  "all",
  "installed",
  "not_installed",
]);
const SOURCE_VALUES = new Set<SourceFilter>(["all", "steam", "other"]);
const FAMILY_VALUES = new Set<FamilyFilter>(["all", "own", "family"]);
const PLAYTIME_VALUES = new Set<PlaytimeFilter>([
  "all",
  "never_played",
  "more_than",
  "less_than",
  "prefer_less",
  "prefer_more",
]);

function clampHours(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  return Math.min(MAX_PLAYTIME_HOURS, Math.max(MIN_PLAYTIME_HOURS, rounded));
}

export function isDefaultFilters(filters: GameFilters): boolean {
  return (
    filters.installed === DEFAULT_FILTERS.installed &&
    filters.source === DEFAULT_FILTERS.source &&
    filters.family === DEFAULT_FILTERS.family &&
    filters.collectionId === DEFAULT_FILTERS.collectionId &&
    filters.playtime === DEFAULT_FILTERS.playtime &&
    filters.minPlaytimeHours === DEFAULT_FILTERS.minPlaytimeHours &&
    filters.maxPlaytimeHours === DEFAULT_FILTERS.maxPlaytimeHours
  );
}

export function loadFilters(): GameFilters {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_FILTERS };
    }
    const parsed = JSON.parse(raw) as Partial<Record<keyof GameFilters, unknown>>;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_FILTERS };
    }

    return {
      installed: INSTALLED_VALUES.has(parsed.installed as InstalledFilter)
        ? (parsed.installed as InstalledFilter)
        : DEFAULT_FILTERS.installed,
      source: SOURCE_VALUES.has(parsed.source as SourceFilter)
        ? (parsed.source as SourceFilter)
        : DEFAULT_FILTERS.source,
      family: FAMILY_VALUES.has(parsed.family as FamilyFilter)
        ? (parsed.family as FamilyFilter)
        : DEFAULT_FILTERS.family,
      collectionId:
        typeof parsed.collectionId === "string"
          ? parsed.collectionId
          : DEFAULT_FILTERS.collectionId,
      playtime: PLAYTIME_VALUES.has(parsed.playtime as PlaytimeFilter)
        ? (parsed.playtime as PlaytimeFilter)
        : DEFAULT_FILTERS.playtime,
      minPlaytimeHours: clampHours(
        parsed.minPlaytimeHours,
        DEFAULT_FILTERS.minPlaytimeHours
      ),
      maxPlaytimeHours: clampHours(
        parsed.maxPlaytimeHours,
        DEFAULT_FILTERS.maxPlaytimeHours
      ),
    };
  } catch {
    return { ...DEFAULT_FILTERS };
  }
}

export function saveFilters(filters: GameFilters): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  } catch {
    // Ignore storage errors (e.g. quota or unavailable storage)
  }
}

export function getPlaytimeWeight(
  minutesPlaytime: number,
  mode: PlaytimeFilter
): number {
  const hours = Math.max(0, minutesPlaytime) / 60;
  if (mode === "prefer_less") {
    return 1 / (1 + Math.log2(1 + hours));
  }
  if (mode === "prefer_more") {
    return 1 + Math.log2(1 + hours);
  }
  return 1;
}
