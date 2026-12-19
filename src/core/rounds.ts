import type { PlayerStats } from "./stats.ts";

export interface MafiaExit {
  playerId: string;
  day: number;
  cause: "night" | "vote";
}

export type RoundFacts =
  | { game: "forehead"; guesserId: string; correct: number; seconds: number }
  | { game: "imposter"; imposterId: string; caught: boolean }
  | {
      game: "mafia";
      winner: "mafia" | "village";
      mafiaIds: string[];
      outIds: string[];
      firstExit: MafiaExit | null;
      detectiveId: string | null;
      mafiaFound: number;
    }
  | {
      game: "charades";
      teams: [string[], string[]];
      scores: [number, number];
      guessedByActor: Record<string, number>;
    };

export interface FinishedRound {
  facts: RoundFacts;
  points: Readonly<Record<string, number>>;
}

export interface RoundRecord extends FinishedRound {
  id: string;
  crewId: string;
  playedAt: number;
}

export interface RoundSave {
  round: RoundRecord;
  stats: PlayerStats[];
}

export const NIGHT_GAP_MS = 6 * 60 * 60 * 1000;

export function nightsFrom(rounds: readonly RoundRecord[]): RoundRecord[][] {
  const nights: RoundRecord[][] = [];
  for (const round of [...rounds].sort((a, b) => a.playedAt - b.playedAt)) {
    const night = nights.at(-1);
    const previous = night?.at(-1);
    if (night && previous && round.playedAt - previous.playedAt < NIGHT_GAP_MS) night.push(round);
    else nights.push([round]);
  }
  return nights;
}

export function roundsTonight(rounds: readonly RoundRecord[], now: number): RoundRecord[] {
  const latest = nightsFrom(rounds).at(-1);
  const lastRound = latest?.at(-1);
  return latest && lastRound && now - lastRound.playedAt < NIGHT_GAP_MS ? latest : [];
}
