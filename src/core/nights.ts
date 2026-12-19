import { nightsFrom, type RoundFacts, type RoundRecord } from "./rounds.ts";

export const MIN_ROUNDS_FOR_A_NIGHT = 3;

export interface NightChampions {
  playerIds: string[];
  points: number;
}

function pointsByPlayer(rounds: readonly RoundRecord[], playerIds: readonly string[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { points } of rounds) {
    for (const id of playerIds) {
      const scored = points[id];
      if (scored !== undefined) totals.set(id, (totals.get(id) ?? 0) + scored);
    }
  }
  return totals;
}

export function nightChampions(rounds: readonly RoundRecord[], playerIds: readonly string[]): NightChampions | null {
  const totals = pointsByPlayer(rounds, playerIds);
  const best = Math.max(0, ...totals.values());
  if (best === 0) return null;
  return { playerIds: playerIds.filter((id) => totals.get(id) === best), points: best };
}

function countedNights(rounds: readonly RoundRecord[]): RoundRecord[][] {
  return nightsFrom(rounds).filter((night) => night.length >= MIN_ROUNDS_FOR_A_NIGHT);
}

export function nightsWon(rounds: readonly RoundRecord[], playerIds: readonly string[]): Map<string, number> {
  const won = new Map<string, number>();
  for (const night of countedNights(rounds)) {
    for (const id of nightChampions(night, playerIds)?.playerIds ?? []) won.set(id, (won.get(id) ?? 0) + 1);
  }
  return won;
}

export function roundsByGame(rounds: readonly RoundRecord[]): Record<RoundFacts["game"], number> {
  const counts = { forehead: 0, mafia: 0, imposter: 0, charades: 0 };
  for (const { facts } of rounds) counts[facts.game] += 1;
  return counts;
}

export interface HeadToHead {
  firstAhead: number;
  secondAhead: number;
  level: number;
}

export function headToHead(rounds: readonly RoundRecord[], firstId: string, secondId: string): HeadToHead {
  const result: HeadToHead = { firstAhead: 0, secondAhead: 0, level: 0 };
  for (const night of countedNights(rounds)) {
    const totals = pointsByPlayer(night, [firstId, secondId]);
    const first = totals.get(firstId);
    const second = totals.get(secondId);
    if (first === undefined || second === undefined) continue;
    if (first > second) result.firstAhead += 1;
    else if (second > first) result.secondAhead += 1;
    else result.level += 1;
  }
  return result;
}
