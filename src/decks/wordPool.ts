import { deckById, difficulties, type Deck, type Difficulty } from "./index.ts";

export type DifficultyChoice = Difficulty | "mixed";

export const difficultyChoices: readonly { value: DifficultyChoice; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "mixed", label: "Mixed" },
];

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
