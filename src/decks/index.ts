import bollywood from "./bollywood.json";
import food from "./food.json";
import people from "./people.json";

export const difficulties = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof difficulties)[number];

export interface DeckWord {
  en: string;
  hi: string | null;
}

export interface Deck {
  id: string;
  label: string;
  words: Record<Difficulty, DeckWord[]>;
}

export const decks: readonly Deck[] = [bollywood, food, people];

export type DeckId = "bollywood" | "food" | "people";

export function deckById(id: string): Deck | undefined {
  return decks.find((deck) => deck.id === id);
}
