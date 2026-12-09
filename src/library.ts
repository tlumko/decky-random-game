import { Navigation, type CCollectionBase, type IAppOverview } from "@decky/ui";
import {
  getPlaytimeWeight,
  type GameFilters,
  type PlaytimeFilter,
} from "./filters";

export type LibraryGame = CCollectionBase["visibleApps"][number];

export interface LibraryCollection {
  id: string;
  name: string;
  appIds: Set<number>;
}

const APP_TYPE_GAME = 1;
const APP_TYPE_SHORTCUT = 1073741824;
const FAVORITES_COLLECTION_ID = "favorite";
const HIDDEN_COLLECTION_ID = "hidden";
const STEAM_ID_64_BASE = 76561197960265728n;

let lastPickedAppId: number | null = null;

function getCollectionAppIds(
  collection: CCollectionBase | null | undefined
): Set<number> {
  if (!collection) {
    return new Set();
  }
  if (Array.isArray(collection.visibleApps)) {
    return new Set(collection.visibleApps.map((app) => app.appid));
  }
  if (collection.apps) {
    return new Set(collection.apps);
  }
  return new Set();
}

function getCurrentAccountId(): number | null {
  try {
    const steamId = window.App?.GetCurrentUser?.()?.strSteamID;
    if (!steamId) {
      return null;
    }
    const accountId = Number(BigInt(steamId) - STEAM_ID_64_BASE);
    return Number.isSafeInteger(accountId) && accountId > 0 ? accountId : null;
  } catch {
    return null;
  }
}

export function getLibraryGames(): LibraryGame[] {
  const store = window.collectionStore;
  if (!store) {
    return [];
  }

  const byId = new Map<number, LibraryGame>();
  const primary =
    store.allGamesCollection?.visibleApps ??
    store.myGamesCollection?.visibleApps ??
    store.allAppsCollection?.visibleApps.filter(
      (app) => app.app_type === APP_TYPE_GAME || app.app_type === APP_TYPE_SHORTCUT
    ) ??
    [];

  for (const app of primary) {
    byId.set(app.appid, app);
  }

  for (const collection of store.sharedLibrariesCollections ?? []) {
    for (const app of collection?.visibleApps ?? []) {
      if (app.app_type === APP_TYPE_GAME) {
        byId.set(app.appid, app);
      }
    }
  }

  for (const app of store.deckDesktopApps?.visibleApps ?? []) {
    byId.set(app.appid, app);
  }

  return Array.from(byId.values());
}

export function getLibraryCollections(): LibraryCollection[] {
  const store = window.collectionStore;
  if (!store) {
    return [];
  }

  const rawCollections: CCollectionBase[] = [...(store.userCollections ?? [])];
  const favorites = store.GetCollection?.(FAVORITES_COLLECTION_ID);
  if (favorites) {
    rawCollections.push(favorites);
  }

  const byId = new Map<string, LibraryCollection>();
  for (const collection of rawCollections) {
    const id = collection?.id;
    if (!id || id === HIDDEN_COLLECTION_ID || byId.has(id)) {
      continue;
    }
    byId.set(id, {
      id,
      name: collection.displayName || id,
      appIds: getCollectionAppIds(collection),
    });
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.id === FAVORITES_COLLECTION_ID) return -1;
    if (b.id === FAVORITES_COLLECTION_ID) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function filterLibraryGames(
  games: LibraryGame[],
  filters: GameFilters,
  collections?: LibraryCollection[]
): LibraryGame[] {
  const store = window.collectionStore;
  const localAppIds = getCollectionAppIds(store?.localGamesCollection);
  const nonSteamAppIds = getCollectionAppIds(store?.deckDesktopApps);

  const myGamesAppIds =
    filters.family !== "all"
      ? getCollectionAppIds(store?.myGamesCollection)
      : new Set<number>();
  const sharedLibraryAppIds = new Set<number>();
  if (filters.family !== "all") {
    for (const collection of store?.sharedLibrariesCollections ?? []) {
      for (const appId of getCollectionAppIds(collection)) {
        sharedLibraryAppIds.add(appId);
      }
    }
  }
  const currentAccountId =
    filters.family !== "all" ? getCurrentAccountId() : null;

  let selectedCollectionAppIds: Set<number> | null = null;
  if (filters.collectionId !== "") {
    const available = collections ?? getLibraryCollections();
    const match = available.find((c) => c.id === filters.collectionId);
    if (match) {
      selectedCollectionAppIds = match.appIds;
    }
  }

  return games.filter((app) => {
    if (filters.installed !== "all") {
      const isInstalled =
        typeof app.local_per_client_data?.installed === "boolean"
          ? app.local_per_client_data.installed
          : localAppIds.has(app.appid);
      if (filters.installed === "installed" && !isInstalled) {
        return false;
      }
      if (filters.installed === "not_installed" && isInstalled) {
        return false;
      }
    }

    const isNonSteam =
      app.app_type === APP_TYPE_SHORTCUT || nonSteamAppIds.has(app.appid);

    if (filters.source !== "all") {
      if (filters.source === "steam" && isNonSteam) {
        return false;
      }
      if (filters.source === "other" && !isNonSteam) {
        return false;
      }
    }

    if (filters.family !== "all") {
      const isOtherFamilyGame = (() => {
        if (isNonSteam) {
          return false;
        }
        const overview = (window.appStore?.m_mapApps?.get(app.appid) ??
          app) as Partial<IAppOverview>;
        if (typeof overview.BIsOwnedByAnotherUser === "function") {
          return overview.BIsOwnedByAnotherUser();
        }
        if (typeof overview.BIsBorrowed === "function") {
          return overview.BIsBorrowed();
        }
        if (typeof store?.BIncludeInSharedLibraryCollection === "function") {
          return store.BIncludeInSharedLibraryCollection(app);
        }
        if (typeof app.owner_account_id === "number" && app.owner_account_id !== 0) {
          return currentAccountId !== null
            ? app.owner_account_id !== currentAccountId
            : true;
        }
        if (
          sharedLibraryAppIds.has(app.appid) &&
          myGamesAppIds.size > 0 &&
          !myGamesAppIds.has(app.appid)
        ) {
          return true;
        }
        return false;
      })();

      if (filters.family === "own" && isOtherFamilyGame) {
        return false;
      }
      if (filters.family === "family" && !isOtherFamilyGame) {
        return false;
      }
    }

    if (selectedCollectionAppIds && !selectedCollectionAppIds.has(app.appid)) {
      return false;
    }

    const minutes = Math.max(0, app.minutes_playtime_forever ?? 0);
    if (filters.playtime === "never_played" && minutes !== 0) {
      return false;
    }
    if (
      filters.playtime === "more_than" &&
      minutes <= filters.minPlaytimeHours * 60
    ) {
      return false;
    }
    if (
      filters.playtime === "less_than" &&
      minutes >= filters.maxPlaytimeHours * 60
    ) {
      return false;
    }

    return true;
  });
}

export function pickRandomGame(
  games: LibraryGame[],
  playtimeMode: PlaytimeFilter = "all"
): LibraryGame | null {
  if (games.length === 0) {
    return null;
  }

  const pool =
    games.length > 1 && lastPickedAppId !== null
      ? games.filter((app) => app.appid !== lastPickedAppId)
      : games;

  if (playtimeMode !== "prefer_less" && playtimeMode !== "prefer_more") {
    const picked = pool[Math.floor(Math.random() * pool.length)];
    lastPickedAppId = picked.appid;
    return picked;
  }

  let totalWeight = 0;
  const weights = pool.map((app) => {
    const weight = getPlaytimeWeight(
      app.minutes_playtime_forever ?? 0,
      playtimeMode
    );
    totalWeight += weight;
    return weight;
  });

  if (totalWeight <= 0) {
    const picked = pool[Math.floor(Math.random() * pool.length)];
    lastPickedAppId = picked.appid;
    return picked;
  }

  let threshold = Math.random() * totalWeight;
  let picked = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) {
    threshold -= weights[i];
    if (threshold < 0) {
      picked = pool[i];
      break;
    }
  }

  lastPickedAppId = picked.appid;
  return picked;
}

export function openGamePage(appId: number): void {
  Navigation.Navigate(`/library/app/${appId}`);
  Navigation.CloseSideMenus();
}
