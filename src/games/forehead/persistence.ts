import { isRecord } from "../../core/isRecord.ts";
import { restoreUsed } from "../../core/usedItems.ts";
import { deckById } from "../../decks/index.ts";
import { difficultyChoices } from "../../decks/wordPool.ts";
import { foreheadReducer, initialForeheadState, type ForeheadState, type Phase } from "./machine.ts";
import { timerChoices } from "./rules.ts";

const phases: readonly Phase[] = ["setup", "ready", "countdown", "play", "timeUp", "summary"];

export function restoreForeheadState(saved: unknown): ForeheadState {
  if (!isRecord(saved) || !isRecord(saved.config)) return initialForeheadState;
  const config = saved.config;
  const defaults = initialForeheadState.config;
  const phase = phases.find((candidate) => candidate === saved.phase) ?? "setup";
  const results = Array.isArray(saved.results)
    ? saved.results.filter(
        (result): result is { word: string; correct: boolean } =>
          isRecord(result) && typeof result.word === "string" && typeof result.correct === "boolean",
      )
    : [];
  return {
    ...initialForeheadState,
    config: {
      guesserId: typeof config.guesserId === "string" ? config.guesserId : null,
      deckId: typeof config.deckId === "string" && deckById(config.deckId) ? config.deckId : defaults.deckId,
      difficulty: difficultyChoices.find((choice) => choice.value === config.difficulty)?.value ?? defaults.difficulty,
      seconds: timerChoices.find((seconds) => seconds === config.seconds) ?? defaults.seconds,
    },
    phase,
    phaseStartedAt: typeof saved.phaseStartedAt === "number" ? saved.phaseStartedAt : 0,
    endsAt: typeof saved.endsAt === "number" ? saved.endsAt : null,
    word: typeof saved.word === "string" ? saved.word : null,
    results,
    used: restoreUsed(saved.used),
  };
}

export function resumeForehead(saved: unknown, now: number): ForeheadState {
  return foreheadReducer(restoreForeheadState(saved), { type: "resume", now });
}
