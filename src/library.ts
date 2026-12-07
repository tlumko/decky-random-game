import { Navigation, type CCollectionBase } from "@decky/ui";

export type LibraryGame = CCollectionBase["visibleApps"][number];

const APP_TYPE_GAME = 1;
const APP_TYPE_SHORTCUT = 1073741824;

let lastPickedAppId: number | null = null;

export function getLibraryGames(): LibraryGame[] {
  const store = window.collectionStore;
  if (!store) {
    return [];
  }

  const byId = new Map<number, LibraryGame>();
  const primary =
    store.myGamesCollection?.visibleApps ??
    store.allGamesCollection?.visibleApps ??
    store.allAppsCollection?.visibleApps.filter(
      (app) => app.app_type === APP_TYPE_GAME || app.app_type === APP_TYPE_SHORTCUT
    ) ??
    [];

  for (const app of primary) {
    byId.set(app.appid, app);
  }

  for (const app of store.deckDesktopApps?.visibleApps ?? []) {
    byId.set(app.appid, app);
  }

  return Array.from(byId.values());
}

export function pickRandomGame(games: LibraryGame[]): LibraryGame | null {
  if (games.length === 0) {
    return null;
  }

  const pool =
    games.length > 1 && lastPickedAppId !== null
      ? games.filter((app) => app.appid !== lastPickedAppId)
      : games;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  lastPickedAppId = picked.appid;
  return picked;
}

export function openGamePage(appId: number): void {
  Navigation.Navigate(`/library/app/${appId}`);
  Navigation.CloseSideMenus();
}
