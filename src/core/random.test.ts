import { drawUnused, seededShuffle } from "./random.ts";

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

describe("drawUnused", () => {
  it("uses up the pool before repeating, and never repeats back to back", () => {
    const pool = ["a", "b", "c"];
    let used: string[] = [];
    const drawn: string[] = [];
    for (let seed = 0; seed < 30; seed += 1) {
      const draw = drawUnused(pool, used, seed);
      if (!draw) throw new Error("nothing drawn");
      drawn.push(draw.item);
      used = draw.used;
    }
    expect(new Set(drawn.slice(0, 3)).size).toBe(3);
    drawn.slice(1).forEach((item, index) => {
      expect(item).not.toBe(drawn[index]);
    });
  });

  it("refills only its own part of a shared list", () => {
    expect(drawUnused(["a"], ["hard", "a"], 1)).toEqual({ item: "a", used: ["hard", "a"] });
  });

  it("returns null for an empty pool", () => {
    expect(drawUnused([], [], 1)).toBeNull();
  });
});
