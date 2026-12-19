import {
  pauseClock,
  remainingMs,
  resumeClock,
  startClock,
  type DiscussionClock,
} from "../../core/discussionClock.ts";
import { drawUnused, seededShuffle } from "../../core/random.ts";
import type { FinishedRound } from "../../core/rounds.ts";
import { toggleSittingOut } from "../../core/seating.ts";
import type { UsedItems } from "../../core/usedItems.ts";
import { poolFor, type DifficultyChoice } from "../../decks/wordPool.ts";
import {
  gamePoints,
  isGameOver,
  MIN_TEAM_SIZE,
  otherTeam,
  teamLookup,
  type Ending,
  type Scores,
  type TeamIndex,
  type Teams,
  type TurnSeconds,
} from "./rules.ts";

export const phases = ["setup", "pass", "act", "recap", "over"] as const;
export type Phase = (typeof phases)[number];

export interface CharadesConfig {
  deckId: string;
  difficulty: DifficultyChoice;
  seconds: TurnSeconds;
  ending: Ending;
  sittingOutIds: string[];
  teamById: Record<string, TeamIndex>;
}

export interface TitleResult {
  title: string;
  correct: boolean;
}

export interface Turn {
  team: TeamIndex;
  actorId: string;
  results: TitleResult[];
}

export interface CharadesState {
  config: CharadesConfig;
  phase: Phase;
  startingTeam: TeamIndex;
  teams: Teams;
  turns: Turn[];
  actorId: string | null;
  title: string | null;
  results: TitleResult[];
  clock: DiscussionClock | null;
  used: UsedItems;
}

export type CharadesAction =
  | { type: "configure"; changes: Partial<Omit<CharadesConfig, "sittingOutIds" | "teamById">> }
  | { type: "toggleSeat"; playerId: string }
  | { type: "setTeams"; teams: Teams }
  | { type: "shuffleTeams"; playerIds: readonly string[]; seed: number }
  | { type: "begin"; teams: Teams; seed: number }
  | { type: "startActing"; now: number }
  | { type: "answer"; correct: boolean; now: number; seed: number }
  | { type: "pause"; now: number }
  | { type: "unpause"; now: number }
  | { type: "timeUp" }
  | { type: "toggleResult"; index: number }
  | { type: "finishTurn"; seed: number }
  | { type: "leave"; playerId: string; seed: number }
  | { type: "rematch"; seed: number }
  | { type: "quit" };

export const initialCharadesState: CharadesState = {
  config: {
    deckId: "bollywood",
    difficulty: "mixed",
    seconds: 120,
    ending: "three",
    sittingOutIds: [],
    teamById: {},
  },
  phase: "setup",
  startingTeam: 0,
  teams: [[], []],
  turns: [],
  actorId: null,
  title: null,
  results: [],
  clock: null,
  used: {},
};

export function currentTeam(state: Pick<CharadesState, "startingTeam" | "turns">): TeamIndex {
  return state.turns.length % 2 === 0 ? state.startingTeam : otherTeam(state.startingTeam);
}

export function correctCount(results: readonly TitleResult[]): number {
  return results.filter((result) => result.correct).length;
}

export function scoresOf(state: Pick<CharadesState, "startingTeam" | "turns" | "results">): Scores {
  const scores: Scores = [0, 0];
  for (const turn of state.turns) scores[turn.team] += correctCount(turn.results);
  scores[currentTeam(state)] += correctCount(state.results);
  return scores;
}

export function isLastTurn(state: CharadesState): boolean {
  return isGameOver(state.config.ending, state.turns.length + 1, scoresOf(state));
}

function byFewestTurns(playerIds: readonly string[], turns: readonly Turn[]): string[] {
  const turnsBy = (id: string) => turns.filter((turn) => turn.actorId === id).length;
  return [...playerIds].sort((a, b) => turnsBy(a) - turnsBy(b));
}

export function nextActorId(state: CharadesState): string | null {
  const turns =
    state.phase === "recap" && state.actorId
      ? [...state.turns, { team: currentTeam(state), actorId: state.actorId, results: state.results }]
      : state.turns;
  const team = currentTeam({ startingTeam: state.startingTeam, turns });
  return byFewestTurns(state.teams[team], turns)[0] ?? null;
}

export function idsWhoCanLeave(state: CharadesState): string[] {
  if (state.phase === "setup" || state.phase === "over") return [];
  return state.teams.filter((team) => team.length > MIN_TEAM_SIZE).flat();
}

export function finishedGame(state: CharadesState): FinishedRound | null {
  if (state.phase !== "over") return null;
  const guessedByActor: Record<string, number> = {};
  for (const turn of state.turns) {
    guessedByActor[turn.actorId] = (guessedByActor[turn.actorId] ?? 0) + correctCount(turn.results);
  }
  const scores = scoresOf(state);
  return {
    facts: { game: "charades", teams: state.teams, scores, guessedByActor },
    points: gamePoints(state.teams, scores),
  };
}

function drawTitle(state: CharadesState, seed: number): CharadesState {
  const { deckId, difficulty } = state.config;
  const draw = drawUnused(poolFor(deckId, difficulty), state.used[deckId] ?? [], seed);
  if (!draw) return state;
  return { ...state, title: draw.item, used: { ...state.used, [deckId]: draw.used } };
}

function startTurn(state: CharadesState, seed: number): CharadesState {
  const fresh: CharadesState = { ...state, phase: "pass", results: [], clock: null };
  return drawTitle({ ...fresh, actorId: nextActorId(fresh) }, seed);
}

function startGame(state: CharadesState, teams: Teams, startingTeam: TeamIndex, seed: number): CharadesState {
  return startTurn({ ...toSetup(state), teams: [[...teams[0]], [...teams[1]]], startingTeam }, seed);
}

export function toSetup(state: CharadesState): CharadesState {
  return { ...initialCharadesState, config: state.config, used: state.used };
}

export function charadesReducer(state: CharadesState, action: CharadesAction): CharadesState {
  const { clock, title } = state;
  switch (action.type) {
    case "configure":
      if (state.phase !== "setup") return state;
      return { ...state, config: { ...state.config, ...action.changes } };

    case "toggleSeat":
      if (state.phase !== "setup") return state;
      return {
        ...state,
        config: { ...state.config, sittingOutIds: toggleSittingOut(state.config.sittingOutIds, action.playerId) },
      };

    case "setTeams":
      if (state.phase !== "setup") return state;
      return { ...state, config: { ...state.config, teamById: teamLookup(action.teams) } };

    case "shuffleTeams": {
      if (state.phase !== "setup") return state;
      const shuffled = seededShuffle(action.playerIds, action.seed);
      const half = Math.ceil(shuffled.length / 2);
      const teams: Teams = [shuffled.slice(0, half), shuffled.slice(half)];
      return { ...state, config: { ...state.config, teamById: teamLookup(teams) } };
    }

    case "begin":
      if (state.phase !== "setup" || action.teams.some((team) => team.length < MIN_TEAM_SIZE)) return state;
      return startGame(
        { ...state, config: { ...state.config, teamById: teamLookup(action.teams) } },
        action.teams,
        0,
        action.seed,
      );

    case "startActing":
      if (state.phase !== "pass") return state;
      return { ...state, phase: "act", clock: startClock(state.config.seconds, action.now) };

    case "answer": {
      if (state.phase !== "act" || !title || !clock || clock.runningSince === null) return state;
      if (remainingMs(clock, action.now) === 0) return state;
      return drawTitle({ ...state, results: [...state.results, { title, correct: action.correct }] }, action.seed);
    }

    case "pause":
      return state.phase === "act" && clock ? { ...state, clock: pauseClock(clock, action.now) } : state;

    case "unpause":
      return state.phase === "act" && clock ? { ...state, clock: resumeClock(clock, action.now) } : state;

    case "timeUp":
      if (state.phase !== "act") return state;
      return {
        ...state,
        phase: "recap",
        clock: null,
        title: null,
        results: title ? [...state.results, { title, correct: false }] : state.results,
      };

    case "toggleResult":
      if (state.phase !== "recap") return state;
      return {
        ...state,
        results: state.results.map((result, index) =>
          index === action.index ? { ...result, correct: !result.correct } : result,
        ),
      };

    case "finishTurn": {
      if (state.phase !== "recap" || !state.actorId) return state;
      const turn: Turn = { team: currentTeam(state), actorId: state.actorId, results: state.results };
      const finished: CharadesState = { ...state, turns: [...state.turns, turn], results: [], actorId: null };
      return isLastTurn(state) ? { ...finished, phase: "over" } : startTurn(finished, action.seed);
    }

    case "leave": {
      if (!idsWhoCanLeave(state).includes(action.playerId)) return state;
      const without = (ids: readonly string[]) => ids.filter((id) => id !== action.playerId);
      const left: CharadesState = {
        ...state,
        teams: [without(state.teams[0]), without(state.teams[1])],
        config: { ...state.config, sittingOutIds: [...state.config.sittingOutIds, action.playerId] },
      };
      const wasActing = state.actorId === action.playerId && state.phase !== "recap";
      return wasActing ? startTurn(left, action.seed) : left;
    }

    case "rematch": {
      if (state.phase !== "over") return state;
      const teams: Teams = [byFewestTurns(state.teams[0], state.turns), byFewestTurns(state.teams[1], state.turns)];
      return startGame(state, teams, otherTeam(state.startingTeam), action.seed);
    }

    case "quit":
      return state.phase === "setup" ? state : toSetup(state);
  }
}
