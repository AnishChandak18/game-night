import { deckById } from "./index.ts";
import { wordPool } from "./wordPool.ts";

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
