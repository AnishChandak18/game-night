import type { DeckWord } from "./index.ts";
import pairs from "./questionPairs.json";

export const answerKinds = ["number", "food", "person", "place", "thing"] as const;
export type AnswerKind = (typeof answerKinds)[number];

export interface QuestionPair {
  id: string;
  kind: AnswerKind;
  real: DeckWord;
  imposter: DeckWord;
}

export const questionPairs = pairs as readonly QuestionPair[];

export function pairById(id: string | null): QuestionPair | undefined {
  return questionPairs.find((pair) => pair.id === id);
}
