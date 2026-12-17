import { deckById, difficulties, type Deck, type Difficulty } from "../../decks/index.ts";

export type DifficultyChoice = Difficulty | "mixed";

export const difficultyChoices: readonly { value: DifficultyChoice; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "mixed", label: "Mixed" },
];

export const timerChoices = [30, 60, 90, 120] as const;
export type TimerSeconds = (typeof timerChoices)[number];

export const COUNTDOWN_FROM = 3;
export const COUNTDOWN_STEP_MS = 900;
export const ANSWER_LOCKOUT_MS = 550;
export const TIME_UP_HOLD_MS = 1400;
export const WARNING_SECONDS = 5;

export function wordPool(deck: Deck, difficulty: DifficultyChoice): string[] {
  const levels = difficulty === "mixed" ? difficulties : [difficulty];
  return levels.flatMap((level) => deck.words[level].map((word) => word.en));
}

export function poolFor(deckId: string, difficulty: DifficultyChoice): string[] {
  const deck = deckById(deckId);
  return deck ? wordPool(deck, difficulty) : [];
}

export function usedKey(deckId: string, difficulty: DifficultyChoice): string {
  return `${deckId}:${difficulty}`;
}

export function difficultyLabel(difficulty: DifficultyChoice): string {
  return difficultyChoices.find((choice) => choice.value === difficulty)?.label ?? difficulty;
}

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = shuffled[index] as T;
    shuffled[index] = shuffled[swapIndex] as T;
    shuffled[swapIndex] = current;
  }
  return shuffled;
}
