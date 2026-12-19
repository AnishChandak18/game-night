import { pauseClock, resumeClock, startClock, type DiscussionClock } from "../../core/discussionClock.ts";
import { games } from "../../core/games.ts";
import { drawUnused, seededShuffle } from "../../core/random.ts";
import { toggleSittingOut } from "../../core/seating.ts";
import type { UsedItems } from "../../core/usedItems.ts";
import { questionPairs } from "../../decks/questionPairs.ts";
import { poolFor, type DifficultyChoice } from "../../decks/wordPool.ts";
import { cleanAnswer, wasCaught, type DiscussionSeconds, type ImposterMode } from "./rules.ts";

export const phases = ["setup", "pass", "clues", "gather", "discuss", "vote", "guess", "result"] as const;
export type Phase = (typeof phases)[number];

export interface ImposterConfig {
  mode: ImposterMode;
  deckId: string;
  difficulty: DifficultyChoice;
  seconds: DiscussionSeconds;
  sittingOutIds: string[];
}

export interface ImposterState {
  config: ImposterConfig;
  phase: Phase;
  round: number;
  dealCount: number;
  playerIds: string[];
  passIndex: number;
  imposterId: string | null;
  prompt: string | null;
  speakingOrder: string[];
  answers: Record<string, string>;
  clock: DiscussionClock | null;
  votedOutId: string | null;
  guessedRight: boolean;
  used: UsedItems;
}

export type ImposterAction =
  | { type: "configure"; changes: Partial<Omit<ImposterConfig, "sittingOutIds">> }
  | { type: "toggleSeat"; playerId: string }
  | { type: "begin"; playerIds: readonly string[]; seed: number }
  | { type: "seen" }
  | { type: "answer"; text: string }
  | { type: "skip"; seed: number }
  | { type: "startDiscussion"; now: number }
  | { type: "setClock"; clock: DiscussionClock }
  | { type: "openVote"; now: number }
  | { type: "backToDiscussion"; now: number }
  | { type: "leave"; playerId: string; seed: number }
  | { type: "vote"; playerId: string | null }
  | { type: "guess"; right: boolean }
  | { type: "nextRound"; seed: number }
  | { type: "quit" };

const QUESTIONS_KEY = "questions";
const questionIds = questionPairs.map((pair) => pair.id);

export const initialImposterState: ImposterState = {
  config: { mode: "words", deckId: "bollywood", difficulty: "easy", seconds: 120, sittingOutIds: [] },
  phase: "setup",
  round: 0,
  dealCount: 0,
  playerIds: [],
  passIndex: 0,
  imposterId: null,
  prompt: null,
  speakingOrder: [],
  answers: {},
  clock: null,
  votedOutId: null,
  guessedRight: false,
  used: {},
};

function deal(state: ImposterState, seed: number): ImposterState {
  const { mode, deckId, difficulty } = state.config;
  const key = mode === "questions" ? QUESTIONS_KEY : deckId;
  const pool = mode === "questions" ? questionIds : poolFor(deckId, difficulty);
  const draw = drawUnused(pool, state.used[key] ?? [], seed);
  if (!draw) return state;
  return {
    ...state,
    phase: "pass",
    dealCount: state.dealCount + 1,
    passIndex: 0,
    imposterId: seededShuffle(state.playerIds, seed + 1)[0] ?? null,
    prompt: draw.item,
    speakingOrder: seededShuffle(state.playerIds, seed + 2),
    answers: {},
    clock: null,
    votedOutId: null,
    guessedRight: false,
    used: { ...state.used, [key]: draw.used },
  };
}

function passOn(state: ImposterState): ImposterState {
  if (state.passIndex < state.playerIds.length - 1) return { ...state, passIndex: state.passIndex + 1 };
  return { ...state, phase: state.config.mode === "words" ? "clues" : "gather" };
}

export function canLeave(state: ImposterState): boolean {
  return state.phase !== "setup" && state.phase !== "result" && state.playerIds.length > games.imposter.minPlayers;
}

export function toSetup(state: ImposterState): ImposterState {
  return { ...initialImposterState, config: state.config, dealCount: state.dealCount, used: state.used };
}

export function imposterReducer(state: ImposterState, action: ImposterAction): ImposterState {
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

    case "begin":
      if (state.phase !== "setup") return state;
      return deal({ ...state, round: 1, playerIds: [...action.playerIds] }, action.seed);

    case "seen":
      return state.phase === "pass" && state.config.mode === "words" ? passOn(state) : state;

    case "answer": {
      const playerId = state.playerIds[state.passIndex];
      const text = cleanAnswer(action.text);
      if (state.phase !== "pass" || state.config.mode !== "questions" || !playerId || !text) return state;
      return passOn({ ...state, answers: { ...state.answers, [playerId]: text } });
    }

    case "skip":
      return state.phase === "pass" ? deal(state, action.seed) : state;

    case "startDiscussion":
      if (state.phase !== "clues" && state.phase !== "gather") return state;
      return { ...state, phase: "discuss", clock: startClock(state.config.seconds, action.now) };

    case "setClock":
      return state.phase === "discuss" ? { ...state, clock: action.clock } : state;

    case "openVote":
      return state.phase === "discuss" ? { ...state, phase: "vote", clock: state.clock && pauseClock(state.clock, action.now) } : state;

    case "backToDiscussion": {
      if (state.phase !== "vote") return state;
      const clock = state.clock ?? startClock(state.config.seconds, action.now);
      return { ...state, phase: "discuss", clock: resumeClock(clock, action.now) };
    }

    case "leave": {
      if (!canLeave(state) || !state.playerIds.includes(action.playerId)) return state;
      const sittingOutIds = [...state.config.sittingOutIds, action.playerId];
      const playerIds = state.playerIds.filter((id) => id !== action.playerId);
      return deal({ ...state, config: { ...state.config, sittingOutIds }, playerIds }, action.seed);
    }

    case "vote": {
      if (state.phase !== "vote") return state;
      const voted: ImposterState = { ...state, votedOutId: action.playerId };
      const getsGuess = state.config.mode === "words" && wasCaught(voted);
      return { ...voted, phase: getsGuess ? "guess" : "result" };
    }

    case "guess":
      return state.phase === "guess" ? { ...state, phase: "result", guessedRight: action.right } : state;

    case "nextRound":
      return state.phase === "result" ? deal({ ...state, round: state.round + 1 }, action.seed) : state;

    case "quit":
      return state.phase === "setup" ? state : toSetup(state);
  }
}
