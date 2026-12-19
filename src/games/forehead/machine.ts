import { seededShuffle } from "../../core/random.ts";
import { poolFor, type DifficultyChoice } from "../../decks/wordPool.ts";
import {
  ANSWER_LOCKOUT_MS,
  COUNTDOWN_FROM,
  COUNTDOWN_STEP_MS,
  TIME_UP_HOLD_MS,
  type TimerSeconds,
} from "./rules.ts";

export type Phase = "setup" | "ready" | "countdown" | "play" | "timeUp" | "summary";

export interface ForeheadConfig {
  guesserId: string | null;
  deckId: string;
  difficulty: DifficultyChoice;
  seconds: TimerSeconds;
}

export interface RoundResult {
  word: string;
  correct: boolean;
}

export interface ForeheadState {
  config: ForeheadConfig;
  phase: Phase;
  phaseStartedAt: number;
  endsAt: number | null;
  word: string | null;
  queue: string[];
  results: RoundResult[];
  used: Record<string, string[]>;
  lockedUntil: number;
}

export type ForeheadAction =
  | { type: "configure"; changes: Partial<ForeheadConfig> }
  | { type: "getReady" }
  | { type: "backToSetup" }
  | { type: "beginCountdown"; now: number }
  | { type: "tick"; now: number; seed: number }
  | { type: "answer"; correct: boolean; now: number; seed: number }
  | { type: "endEarly"; now: number }
  | { type: "toggleResult"; index: number }
  | { type: "saveRound"; playerIds: readonly string[]; passOn: boolean }
  | { type: "discardRound" }
  | { type: "resume"; now: number };

export const initialForeheadState: ForeheadState = {
  config: { guesserId: null, deckId: "bollywood", difficulty: "mixed", seconds: 60 },
  phase: "setup",
  phaseStartedAt: 0,
  endsAt: null,
  word: null,
  queue: [],
  results: [],
  used: {},
  lockedUntil: 0,
};

function drawWord(state: ForeheadState, seed: number): ForeheadState {
  const { deckId, difficulty } = state.config;
  let queue = state.queue;
  let used = state.used;

  if (queue.length === 0) {
    const pool = poolFor(deckId, difficulty);
    const playedThisRound = new Set(state.results.map((result) => result.word));
    const usedBefore = new Set(used[deckId] ?? []);
    let fresh = pool.filter((word) => !usedBefore.has(word) && !playedThisRound.has(word));
    if (fresh.length === 0) {
      used = { ...used, [deckId]: (used[deckId] ?? []).filter((word) => !pool.includes(word)) };
      fresh = pool.filter((word) => !playedThisRound.has(word));
    }
    if (fresh.length === 0) fresh = pool;
    queue = seededShuffle(fresh, seed);
  }

  const word = queue.at(-1) ?? null;
  return {
    ...state,
    word,
    queue: queue.slice(0, -1),
    used: word ? { ...used, [deckId]: [...(used[deckId] ?? []), word] } : used,
  };
}

export function countdownValue(state: ForeheadState, now: number): number {
  return Math.max(1, COUNTDOWN_FROM - Math.floor(Math.max(0, now - state.phaseStartedAt) / COUNTDOWN_STEP_MS));
}

export function secondsLeft(state: ForeheadState, now: number): number {
  if (state.phase === "timeUp") return 0;
  if (state.endsAt === null) return state.config.seconds;
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000));
}

export function correctCount(state: Pick<ForeheadState, "results">): number {
  return state.results.filter((result) => result.correct).length;
}

export function isLocked(state: ForeheadState, now: number): boolean {
  return now < state.lockedUntil;
}

export function lastResult(state: ForeheadState): RoundResult | undefined {
  return state.results.at(-1);
}

export function nextGuesserId(currentId: string | null, playerIds: readonly string[]): string | null {
  if (playerIds.length === 0) return null;
  const index = currentId ? playerIds.indexOf(currentId) : -1;
  return playerIds[(index + 1) % playerIds.length] ?? null;
}

function toSummary(state: ForeheadState, now: number): ForeheadState {
  return { ...state, phase: "summary", phaseStartedAt: now, endsAt: null, word: null, queue: [], lockedUntil: 0 };
}

function toSetup(state: ForeheadState): ForeheadState {
  return { ...state, phase: "setup", endsAt: null, word: null, queue: [], results: [], lockedUntil: 0 };
}

export function foreheadReducer(state: ForeheadState, action: ForeheadAction): ForeheadState {
  switch (action.type) {
    case "configure":
      if (state.phase !== "setup") return state;
      return { ...state, config: { ...state.config, ...action.changes } };

    case "getReady":
      if (state.phase !== "setup" || !state.config.guesserId) return state;
      return { ...state, phase: "ready" };

    case "backToSetup":
      return state.phase === "ready" ? toSetup(state) : state;

    case "beginCountdown":
      if (state.phase !== "ready") return state;
      return { ...state, phase: "countdown", phaseStartedAt: action.now, results: [], queue: [], word: null };

    case "tick": {
      if (state.phase === "countdown" && action.now - state.phaseStartedAt >= COUNTDOWN_FROM * COUNTDOWN_STEP_MS) {
        const playing: ForeheadState = {
          ...state,
          phase: "play",
          phaseStartedAt: action.now,
          endsAt: action.now + state.config.seconds * 1000,
          lockedUntil: 0,
        };
        return drawWord(playing, action.seed);
      }
      if (state.phase === "play" && state.endsAt !== null && action.now >= state.endsAt) {
        return { ...state, phase: "timeUp", phaseStartedAt: action.now, lockedUntil: 0 };
      }
      if (state.phase === "timeUp" && action.now - state.phaseStartedAt >= TIME_UP_HOLD_MS) {
        return toSummary(state, action.now);
      }
      return state;
    }

    case "answer": {
      if (state.phase !== "play" || !state.word || isLocked(state, action.now)) return state;
      if (state.endsAt !== null && action.now >= state.endsAt) return state;
      const answered: ForeheadState = {
        ...state,
        results: [...state.results, { word: state.word, correct: action.correct }],
        lockedUntil: action.now + ANSWER_LOCKOUT_MS,
      };
      return drawWord(answered, action.seed);
    }

    case "endEarly":
      if (state.phase === "countdown") return { ...state, phase: "ready", results: [], word: null, queue: [] };
      if (state.phase === "play" || state.phase === "timeUp") return toSummary(state, action.now);
      return state;

    case "toggleResult": {
      if (state.phase !== "summary") return state;
      return {
        ...state,
        results: state.results.map((result, index) =>
          index === action.index ? { ...result, correct: !result.correct } : result,
        ),
      };
    }

    case "saveRound": {
      if (state.phase !== "summary") return state;
      const guesserId = nextGuesserId(state.config.guesserId, action.playerIds);
      const saved = toSetup({ ...state, config: { ...state.config, guesserId } });
      return action.passOn && guesserId ? { ...saved, phase: "ready" } : saved;
    }

    case "discardRound":
      return state.phase === "summary" ? toSetup(state) : state;

    case "resume":
      if (state.phase === "countdown") return { ...state, phase: "ready", results: [], word: null, queue: [] };
      if (state.phase === "play" || state.phase === "timeUp") return toSummary(state, action.now);
      return state;
  }
}
