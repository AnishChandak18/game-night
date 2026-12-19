import { restoreClock } from "../../core/discussionClock.ts";
import { isRecord } from "../../core/isRecord.ts";
import { restoreUsed } from "../../core/usedItems.ts";
import { deckById } from "../../decks/index.ts";
import { pairById } from "../../decks/questionPairs.ts";
import { difficultyChoices } from "../../decks/wordPool.ts";
import { initialImposterState, phases, type ImposterConfig, type ImposterState } from "./machine.ts";
import { discussionChoices, modeChoices } from "./rules.ts";

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

function restoreConfig(saved: Record<string, unknown>): ImposterConfig {
  const defaults = initialImposterState.config;
  return {
    mode: modeChoices.find((choice) => choice.value === saved.mode)?.value ?? defaults.mode,
    deckId: typeof saved.deckId === "string" && deckById(saved.deckId) ? saved.deckId : defaults.deckId,
    difficulty: difficultyChoices.find((choice) => choice.value === saved.difficulty)?.value ?? defaults.difficulty,
    seconds: discussionChoices.find((seconds) => seconds === saved.seconds) ?? defaults.seconds,
    sittingOutIds: strings(saved.sittingOutIds),
  };
}

export function restoreImposterState(saved: unknown): ImposterState {
  if (!isRecord(saved) || !isRecord(saved.config)) return initialImposterState;
  const config = restoreConfig(saved.config);
  const atSetup: ImposterState = {
    ...initialImposterState,
    config,
    dealCount: count(saved.dealCount),
    used: restoreUsed(saved.used),
  };

  const phase = phases.find((candidate) => candidate === saved.phase) ?? "setup";
  const playerIds = strings(saved.playerIds);
  const imposterId = playerIds.find((id) => id === saved.imposterId);
  const prompt = typeof saved.prompt === "string" ? saved.prompt : null;
  const speakingOrder = strings(saved.speakingOrder);
  const passIndex = count(saved.passIndex);
  const clock = restoreClock(saved.clock);
  const answers: Record<string, string> = {};
  if (isRecord(saved.answers)) {
    for (const id of playerIds) {
      const answer = saved.answers[id];
      if (typeof answer === "string") answers[id] = answer;
    }
  }

  const promptExists = config.mode === "questions" ? pairById(prompt) !== undefined : Boolean(prompt);
  const isPlayable =
    phase !== "setup" &&
    imposterId !== undefined &&
    promptExists &&
    passIndex < playerIds.length &&
    speakingOrder.length === playerIds.length &&
    (phase !== "discuss" || clock !== null);
  if (!isPlayable) return atSetup;

  return {
    ...atSetup,
    phase,
    round: Math.max(1, count(saved.round)),
    playerIds,
    passIndex,
    imposterId,
    prompt,
    speakingOrder,
    answers,
    clock,
    votedOutId: playerIds.find((id) => id === saved.votedOutId) ?? null,
    guessedRight: saved.guessedRight === true,
  };
}
