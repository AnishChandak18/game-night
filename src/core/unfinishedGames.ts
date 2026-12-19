import type { GameId } from "./games.ts";
import { isRecord } from "./isRecord.ts";
import { savedStrings } from "./savedValues.ts";
import { loadGame } from "./storage.ts";

const groupGames: readonly GameId[] = ["mafia", "imposter", "charades"];
const restingPhases: readonly unknown[] = ["setup", "result", "over"];

export interface UnfinishedGame {
  gameId: GameId;
  seatedIds: string[];
}

export async function unfinishedGames(crewId: string): Promise<UnfinishedGame[]> {
  const saves = await Promise.all(groupGames.map((gameId) => loadGame(gameId, crewId)));
  return saves
    .filter((saved) => saved !== undefined)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .flatMap(({ gameId, state }) => {
      if (!isRecord(state) || restingPhases.includes(state.phase)) return [];
      const { playerIds, teams } = state;
      const seatedIds = [...savedStrings(playerIds), ...(Array.isArray(teams) ? savedStrings(teams.flat()) : [])];
      return [{ gameId, seatedIds }];
    });
}
