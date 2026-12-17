import { decks, difficulties } from "./index.ts";

describe("decks", () => {
  it("have unique ids and labels", () => {
    expect(new Set(decks.map((deck) => deck.id)).size).toBe(decks.length);
    expect(new Set(decks.map((deck) => deck.label)).size).toBe(decks.length);
  });

  it.each(decks.map((deck) => [deck.id, deck] as const))("%s has words at every difficulty", (_id, deck) => {
    for (const difficulty of difficulties) {
      expect(deck.words[difficulty].length).toBeGreaterThanOrEqual(20);
    }
  });

  it.each(decks.map((deck) => [deck.id, deck] as const))("%s has no repeated or blank words", (_id, deck) => {
    const all = difficulties.flatMap((difficulty) => deck.words[difficulty].map((word) => word.en.trim()));
    expect(all.every((word) => word.length > 0)).toBe(true);
    const lower = all.map((word) => word.toLocaleLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  it("keeps a Hinglish slot on every word", () => {
    for (const deck of decks) {
      for (const difficulty of difficulties) {
        for (const word of deck.words[difficulty]) expect(word).toHaveProperty("hi");
      }
    }
  });
});
