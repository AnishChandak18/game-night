import { createContext, useContext } from "react";
import type { Crew } from "./crews.ts";
import type { GameId } from "./games.ts";
import type { NameError } from "./players.ts";
import type { Settings } from "./settings.ts";
import type { PlayerStats } from "./stats.ts";

export type LoadStatus = "loading" | "ready" | "error";

export interface GameNightActions {
  addPlayer: (name: string) => NameError | null;
  renamePlayer: (playerId: string, name: string) => NameError | null;
  removePlayer: (playerId: string) => void;
  createCrew: (name: string) => NameError | null;
  renameCrew: (crewId: string, name: string) => NameError | null;
  deleteCrew: (crewId: string) => void;
  selectCrew: (crewId: string) => void;
  recordRound: (playerId: string, game: GameId, points: number) => void;
  updateSettings: (changes: Partial<Settings>) => void;
  resetAllData: () => Promise<void>;
}

export interface GameNightValue extends GameNightActions {
  status: LoadStatus;
  crews: Crew[];
  activeCrew: Crew | null;
  statsByPlayer: ReadonlyMap<string, PlayerStats>;
  settings: Settings;
}

export const GameNightContext = createContext<GameNightValue | null>(null);

export function useGameNight(): GameNightValue {
  const value = useContext(GameNightContext);
  if (!value) throw new Error("useGameNight must be used inside <GameNightProvider>");
  return value;
}
