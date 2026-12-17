import { deckById } from "../../decks/index.ts";
import { seededShuffle, wordPool } from "./rules.ts";

describe("wordPool", () => {
  const food = deckById("food");
  if (!food) throw new Error("food deck missing");

  it("uses one difficulty, or all of them for mixed", () => {
    expect(wordPool(food, "easy")).toHaveLength(food.words.easy.length);
    expect(wordPool(food, "mixed")).toHaveLength(
      food.words.easy.length + food.words.medium.length + food.words.hard.length,
    );
  });
});

describe("seededShuffle", () => {
  const items = Array.from({ length: 30 }, (_, index) => index);

  it("is a permutation", () => {
    expect([...seededShuffle(items, 42)].sort((a, b) => a - b)).toEqual(items);
  });

  it("is deterministic for a seed and varies across seeds", () => {
    expect(seededShuffle(items, 7)).toEqual(seededShuffle(items, 7));
    expect(seededShuffle(items, 7)).not.toEqual(seededShuffle(items, 8));
  });

  it("does not modify its input", () => {
    const copy = [...items];
    seededShuffle(items, 1);
    expect(items).toEqual(copy);
  });
});
