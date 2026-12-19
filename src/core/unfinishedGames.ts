import type { GameId } from "./games.ts";
import { isRecord } from "./isRecord.ts";
import { savedStrings } from "./savedValues.ts";
import { loadGame } from "./storage.ts";

const groupGames: readonly GameId[] = ["mafia", "imposter", "charades"];
const restingPhases: readonly unknown[] = ["setup", "result", "over"];

export async function unfinishedGamesWith(playerId: string, crewId: string): Promise<GameId[]> {
  const saves = await Promise.all(groupGames.map((gameId) => loadGame(gameId, crewId)));
  return saves.flatMap((saved) => {
    if (!saved || !isRecord(saved.state) || restingPhases.includes(saved.state.phase)) return [];
    const { playerIds, teams } = saved.state;
    const seatedIds = [...savedStrings(playerIds), ...(Array.isArray(teams) ? savedStrings(teams.flat()) : [])];
    return seatedIds.includes(playerId) ? [saved.gameId] : [];
  });
}
