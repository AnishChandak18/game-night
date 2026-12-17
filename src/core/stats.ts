import type { GameId } from "./games.ts";

export interface PlayerStats {
  playerId: string;
  crewId: string;
  pointsByGame: Partial<Record<GameId, number>>;
  roundsByGame: Partial<Record<GameId, number>>;
}

export function emptyStats(playerId: string, crewId: string): PlayerStats {
  return { playerId, crewId, pointsByGame: {}, roundsByGame: {} };
}

export function totalPoints(stats: PlayerStats | undefined): number {
  if (!stats) return 0;
  return Object.values(stats.pointsByGame).reduce((sum, points) => sum + points, 0);
}

export function recordRound(stats: PlayerStats, game: GameId, points: number): PlayerStats {
  return {
    ...stats,
    pointsByGame: { ...stats.pointsByGame, [game]: (stats.pointsByGame[game] ?? 0) + points },
    roundsByGame: { ...stats.roundsByGame, [game]: (stats.roundsByGame[game] ?? 0) + 1 },
  };
}

export function championIds(playerIds: readonly string[], statsByPlayer: ReadonlyMap<string, PlayerStats>): Set<string> {
  const totals = playerIds.map((id) => ({ id, points: totalPoints(statsByPlayer.get(id)) }));
  const best = Math.max(0, ...totals.map((entry) => entry.points));
  if (best === 0) return new Set();
  return new Set(totals.filter((entry) => entry.points === best).map((entry) => entry.id));
}
