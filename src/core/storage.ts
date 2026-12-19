import { openDB, type DBSchema, type IDBPDatabase, type IDBPObjectStore, type StoreNames } from "idb";
import type { Crew } from "./crews.ts";
import type { GameId } from "./games.ts";
import type { RoundRecord, RoundSave } from "./rounds.ts";
import { defaultSettings, type Settings } from "./settings.ts";
import type { PlayerStats } from "./stats.ts";

export const DB_NAME = "game-night";
const DB_VERSION = 2;
const SETTINGS_KEY = "settings";

export interface SavedGame {
  id: string;
  gameId: GameId;
  crewId: string | null;
  updatedAt: number;
  state: unknown;
}

function savedGameId(gameId: GameId, crewId: string | null): string {
  return `${gameId}:${crewId ?? "none"}`;
}

interface GameNightSchema extends DBSchema {
  crews: { key: string; value: Crew };
  stats: { key: string; value: PlayerStats; indexes: { byCrew: string } };
  rounds: { key: string; value: RoundRecord; indexes: { byCrew: string } };
  games: { key: string; value: SavedGame };
  meta: { key: string; value: unknown };
}

export type GameNightDb = IDBPDatabase<GameNightSchema>;

async function giveGamesToTheirCrews(
  games: IDBPObjectStore<GameNightSchema, ArrayLike<StoreNames<GameNightSchema>>, "games", "versionchange">,
): Promise<void> {
  for (const game of await games.getAll()) {
    await games.delete(game.id);
    await games.put({ ...game, id: savedGameId(game.gameId, game.crewId) });
  }
}

let dbPromise: Promise<GameNightDb> | null = null;

export function openGameNightDb(): Promise<GameNightDb> {
  dbPromise ??= openDB<GameNightSchema>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, _newVersion, tx) {
      if (oldVersion < 1) {
        db.createObjectStore("crews", { keyPath: "id" });
        db.createObjectStore("stats", { keyPath: "playerId" }).createIndex("byCrew", "crewId");
        db.createObjectStore("games", { keyPath: "id" });
        db.createObjectStore("meta");
      }
      if (oldVersion < 2) {
        db.createObjectStore("rounds", { keyPath: "id" }).createIndex("byCrew", "crewId");
        void giveGamesToTheirCrews(tx.objectStore("games"));
      }
    },
    blocking() {
      void dbPromise?.then((db) => {
        db.close();
      });
      dbPromise = null;
    },
  });
  return dbPromise;
}

export async function closeGameNightDb(): Promise<void> {
  const pending = dbPromise;
  dbPromise = null;
  if (pending) (await pending).close();
}

export interface StoredData {
  crews: Crew[];
  stats: PlayerStats[];
  settings: Settings;
}

export async function loadAll(): Promise<StoredData> {
  const db = await openGameNightDb();
  const [crews, stats, storedSettings] = await Promise.all([
    db.getAll("crews"),
    db.getAll("stats"),
    db.get("meta", SETTINGS_KEY),
  ]);
  crews.sort((a, b) => a.createdAt - b.createdAt);
  return { crews, stats, settings: { ...defaultSettings, ...(storedSettings as Partial<Settings> | undefined) } };
}

export async function saveCrew(crew: Crew): Promise<void> {
  const db = await openGameNightDb();
  await db.put("crews", crew);
}

export async function deleteCrewData(crewId: string): Promise<void> {
  const db = await openGameNightDb();
  const tx = db.transaction(["crews", "stats", "rounds", "games"], "readwrite");
  const statsStore = tx.objectStore("stats");
  const roundsStore = tx.objectStore("rounds");
  const gamesStore = tx.objectStore("games");
  const [playerIds, roundIds, games] = await Promise.all([
    statsStore.index("byCrew").getAllKeys(crewId),
    roundsStore.index("byCrew").getAllKeys(crewId),
    gamesStore.getAll(),
  ]);
  await Promise.all([
    tx.objectStore("crews").delete(crewId),
    ...playerIds.map((id) => statsStore.delete(id)),
    ...roundIds.map((id) => roundsStore.delete(id)),
    ...games.filter((game) => game.crewId === crewId).map((game) => gamesStore.delete(game.id)),
    tx.done,
  ]);
}

export async function saveRound({ round, stats }: RoundSave): Promise<void> {
  const db = await openGameNightDb();
  const tx = db.transaction(["rounds", "stats"], "readwrite");
  await Promise.all([
    tx.objectStore("rounds").add(round),
    ...stats.map((entry) => tx.objectStore("stats").put(entry)),
    tx.done,
  ]);
}

export async function loadRounds(crewId: string): Promise<RoundRecord[]> {
  const db = await openGameNightDb();
  const rounds = await db.getAllFromIndex("rounds", "byCrew", crewId);
  return rounds.sort((a, b) => a.playedAt - b.playedAt);
}

export async function deleteStats(playerId: string): Promise<void> {
  const db = await openGameNightDb();
  await db.delete("stats", playerId);
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await openGameNightDb();
  await db.put("meta", settings, SETTINGS_KEY);
}

export async function loadGame(gameId: GameId, crewId: string | null): Promise<SavedGame | undefined> {
  const db = await openGameNightDb();
  return db.get("games", savedGameId(gameId, crewId));
}

export async function saveGame(game: Omit<SavedGame, "id">): Promise<void> {
  const db = await openGameNightDb();
  await db.put("games", { ...game, id: savedGameId(game.gameId, game.crewId) });
}

export async function clearAllData(): Promise<void> {
  const db = await openGameNightDb();
  const tx = db.transaction(["crews", "stats", "rounds", "games", "meta"], "readwrite");
  await Promise.all([
    tx.objectStore("crews").clear(),
    tx.objectStore("stats").clear(),
    tx.objectStore("rounds").clear(),
    tx.objectStore("games").clear(),
    tx.objectStore("meta").clear(),
    tx.done,
  ]);
}

let persistenceRequested = false;

export function requestPersistentStorage(): void {
  if (persistenceRequested) return;
  persistenceRequested = true;
  if (!("storage" in navigator) || typeof navigator.storage.persist !== "function") return;
  void navigator.storage.persist().catch(() => false);
}
