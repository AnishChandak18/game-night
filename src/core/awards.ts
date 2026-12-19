import { countOf, times } from "./countOf.ts";
import type { RoundFacts, RoundRecord } from "./rounds.ts";

export type AwardId = "fastestGuesser" | "bestBluffer" | "sharpestDetective" | "firstToGo" | "starActor" | "greatEscape";

export interface Award {
  id: AwardId;
  playerIds: string[];
  reason: string;
}

export const MAX_AWARDS = 4;

type FactsOf<Game extends RoundFacts["game"]> = Extract<RoundFacts, { game: Game }>;

function factsOf<Game extends RoundFacts["game"]>(rounds: readonly RoundRecord[], game: Game): FactsOf<Game>[] {
  return rounds.map((round) => round.facts).filter((facts): facts is FactsOf<Game> => facts.game === game);
}

function leaders(scores: ReadonlyMap<string, number>): { playerIds: string[]; score: number } | null {
  const score = Math.max(0, ...scores.values());
  if (score === 0) return null;
  return { playerIds: [...scores].filter(([, value]) => value === score).map(([id]) => id), score };
}

function tally(entries: readonly (readonly [string, number])[], present: ReadonlySet<string>): Map<string, number> {
  const totals = new Map<string, number>();
  for (const [id, amount] of entries) if (present.has(id)) totals.set(id, (totals.get(id) ?? 0) + amount);
  return totals;
}

type AwardRule = (rounds: readonly RoundRecord[], present: ReadonlySet<string>) => Award | null;

const fastestGuesser: AwardRule = (rounds, present) => {
  const turns = factsOf(rounds, "forehead")
    .filter((turn) => turn.correct > 0 && present.has(turn.guesserId))
    .sort((a, b) => b.correct / b.seconds - a.correct / a.seconds || b.correct - a.correct);
  const [best] = turns;
  if (!best) return null;
  const asFast = turns.filter((turn) => turn.correct === best.correct && turn.seconds === best.seconds);
  return {
    id: "fastestGuesser",
    playerIds: [...new Set(asFast.map((turn) => turn.guesserId))],
    reason: `${String(best.correct)} in ${String(best.seconds)} s`,
  };
};

const bestBluffer: AwardRule = (rounds, present) => {
  const turns = factsOf(rounds, "imposter");
  const escapes = leaders(tally(turns.map((turn) => [turn.imposterId, turn.caught ? 0 : 1]), present));
  if (!escapes) return null;
  const timesCaught = (id: string) => turns.filter((turn) => turn.caught && turn.imposterId === id).length;
  const fewest = Math.min(...escapes.playerIds.map(timesCaught));
  return {
    id: "bestBluffer",
    playerIds: escapes.playerIds.filter((id) => timesCaught(id) === fewest),
    reason: escapes.score > 1 && fewest === 0 ? "never caught" : `got away ${times(escapes.score)}`,
  };
};

const sharpestDetective: AwardRule = (rounds, present) => {
  const found = factsOf(rounds, "mafia").flatMap(({ detectiveId, mafiaFound }) =>
    detectiveId ? [[detectiveId, mafiaFound] as const] : [],
  );
  const best = leaders(tally(found, present));
  return best && { id: "sharpestDetective", playerIds: best.playerIds, reason: `found ${String(best.score)} Mafia` };
};

const firstToGo: AwardRule = (rounds, present) => {
  const [quickest] = factsOf(rounds, "mafia")
    .flatMap(({ firstExit }) => (firstExit && present.has(firstExit.playerId) ? [firstExit] : []))
    .sort((a, b) => a.day - b.day || Number(a.cause === "vote") - Number(b.cause === "vote"));
  if (!quickest) return null;
  const { playerId, day, cause } = quickest;
  return {
    id: "firstToGo",
    playerIds: [playerId],
    reason: cause === "night" ? `out on night ${String(day)}` : `voted out on day ${String(day)}`,
  };
};

const starActor: AwardRule = (rounds, present) => {
  const guessed = factsOf(rounds, "charades").flatMap(({ guessedByActor }) => Object.entries(guessedByActor));
  const best = leaders(tally(guessed, present));
  return best && { id: "starActor", playerIds: best.playerIds, reason: `${countOf(best.score, "title")} guessed` };
};

const greatEscape: AwardRule = (rounds, present) => {
  const escapes = factsOf(rounds, "mafia").flatMap(({ winner, mafiaIds, outIds }) => {
    const [survivor, ...others] = mafiaIds.filter((id) => !outIds.includes(id));
    return winner === "mafia" && survivor && others.length === 0 ? [{ survivor, wasAlone: mafiaIds.length === 1 }] : [];
  });
  const best = leaders(tally(escapes.map(({ survivor }) => [survivor, 1]), present));
  if (!best) return null;
  const alwaysAlone = escapes.every(({ survivor, wasAlone }) => wasAlone || !best.playerIds.includes(survivor));
  return {
    id: "greatEscape",
    playerIds: best.playerIds,
    reason: alwaysAlone ? "won as the only Mafia" : "won as the last Mafia left",
  };
};

const rules: readonly AwardRule[] = [
  fastestGuesser,
  bestBluffer,
  sharpestDetective,
  firstToGo,
  starActor,
  greatEscape,
];

function choices(awards: readonly Award[], size: number): Award[][] {
  if (size === 0) return [[]];
  return awards.flatMap((award, index) => choices(awards.slice(index + 1), size - 1).map((rest) => [award, ...rest]));
}

function peopleIn(awards: readonly Award[]): number {
  return new Set(awards.flatMap((award) => award.playerIds)).size;
}

export function nightAwards(rounds: readonly RoundRecord[], playerIds: readonly string[]): Award[] {
  const present = new Set(playerIds);
  const earned = rules.flatMap((rule) => rule(rounds, present) ?? []);
  if (earned.length <= MAX_AWARDS) return earned;
  return choices(earned, MAX_AWARDS).reduce((best, choice) => (peopleIn(choice) > peopleIn(best) ? choice : best));
}
